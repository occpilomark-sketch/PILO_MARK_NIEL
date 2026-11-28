<?php
// Winners endpoint: /api/winners.php
// GET              -> list all winners (or filter by item with ?item_id=1)
// POST   {...}     -> finalize/record winner for an auction item

require __DIR__ . '/db.php';

$method = $_SERVER['REQUEST_METHOD'];
$itemId = isset($_GET['item_id']) ? (int)$_GET['item_id'] : null;

switch ($method) {
    case 'GET':
        if ($itemId) {
            $stmt = db()->prepare('SELECT * FROM winners WHERE item_id = ? ORDER BY id DESC');
            $stmt->execute([$itemId]);
            json_out($stmt->fetchAll());
        }

        $stmt = db()->query('SELECT * FROM winners ORDER BY id DESC');
        json_out($stmt->fetchAll());
        break;

    case 'POST':
        $data = json_in();
        $targetItemId = isset($data['item_id']) ? (int)$data['item_id'] : 0;
        $declaredBy = isset($data['declared_by']) ? (int)$data['declared_by'] : 1;

        if ($targetItemId <= 0) {
            json_out(['error' => 'item_id is required'], 422);
        }

        $pdo = db();
        $pdo->beginTransaction();

        try {
            $itemStmt = $pdo->prepare('SELECT * FROM auction_items WHERE id = ? FOR UPDATE');
            $itemStmt->execute([$targetItemId]);
            $item = $itemStmt->fetch();

            if (!$item) {
                $pdo->rollBack();
                json_out(['error' => 'Auction item not found'], 404);
            }

            $existingStmt = $pdo->prepare('SELECT * FROM winners WHERE item_id = ?');
            $existingStmt->execute([$targetItemId]);
            if ($existingStmt->fetch()) {
                $pdo->rollBack();
                json_out(['error' => 'Winner already declared for this item'], 409);
            }

            $bidStmt = $pdo->prepare(
                "SELECT * FROM bids WHERE item_id = ? AND status = 'valid' ORDER BY bid_amount DESC, id DESC LIMIT 1"
            );
            $bidStmt->execute([$targetItemId]);
            $winningBid = $bidStmt->fetch();

            if (!$winningBid) {
                $pdo->rollBack();
                json_out(['error' => 'No valid bids found for this item'], 422);
            }

            $bidId = (int)$winningBid['id'];
            $bidderId = (int)$winningBid['bidder_id'];
            $winningAmount = (float)$winningBid['bid_amount'];

            $insertStmt = $pdo->prepare(
                'INSERT INTO winners (item_id, bid_id, bidder_id, winning_bid, declared_by) VALUES (?, ?, ?, ?, ?)'
            );
            $insertStmt->execute([$targetItemId, $bidId, $bidderId, $winningAmount, $declaredBy]);
            $winnerRowId = (int)$pdo->lastInsertId();

            $closeStmt = $pdo->prepare("UPDATE auction_items SET status = 'closed' WHERE id = ?");
            $closeStmt->execute([$targetItemId]);

            $pdo->commit();

            json_out([
                'id' => $winnerRowId,
                'item_id' => $targetItemId,
                'bid_id' => $bidId,
                'bidder_id' => $bidderId,
                'winning_bid' => number_format($winningAmount, 2, '.', ''),
                'declared_by' => $declaredBy,
                'item_status' => 'closed'
            ], 201);
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
        break;

    default:
        json_out(['error' => 'Method not allowed'], 405);
}