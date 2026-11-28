<?php
// Bids endpoint: /api/bids.php
// GET              -> list all bids (or filter by item with ?item_id=1)
// POST   {...}     -> place a bid on an auction item

require __DIR__ . '/db.php';

$method = $_SERVER['REQUEST_METHOD'];
$itemId = isset($_GET['item_id']) ? (int)$_GET['item_id'] : null;

switch ($method) {
    case 'GET':
        if ($itemId) {
            $stmt = db()->prepare('SELECT * FROM bids WHERE item_id = ? ORDER BY id DESC');
            $stmt->execute([$itemId]);
            json_out($stmt->fetchAll());
        }

        $stmt = db()->query('SELECT * FROM bids ORDER BY id DESC');
        json_out($stmt->fetchAll());
        break;

    case 'POST':
        $data = json_in();
        $targetItemId = isset($data['item_id']) ? (int)$data['item_id'] : 0;
        $bidderId = isset($data['bidder_id']) ? (int)$data['bidder_id'] : 0;
        $amount = isset($data['bid_amount']) ? (float)$data['bid_amount'] : (float)($data['amount'] ?? 0);

        if ($targetItemId <= 0 || $bidderId <= 0 || $amount <= 0) {
            json_out(['error' => 'item_id, bidder_id, and positive bid_amount are required'], 422);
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

            if (($item['status'] ?? '') !== 'open') {
                $pdo->rollBack();
                json_out(['error' => 'Auction item is not open for bidding'], 422);
            }

            $currentHighest = (float)($item['current_highest_bid'] ?? 0);
            $startingPrice = (float)($item['starting_price'] ?? 0);
            $minIncrement = (float)($item['min_increment'] ?? 1);
            $minimumRequired = $currentHighest > 0 ? ($currentHighest + $minIncrement) : $startingPrice;

            if ($amount < $minimumRequired) {
                $pdo->rollBack();
                json_out([
                    'error' => 'Bid amount is too low',
                    'minimum_required' => number_format($minimumRequired, 2, '.', '')
                ], 422);
            }

            $outbidStmt = $pdo->prepare(
                "UPDATE bids SET status = 'outbid' WHERE item_id = ? AND status = 'valid'"
            );
            $outbidStmt->execute([$targetItemId]);

            $insertStmt = $pdo->prepare(
                "INSERT INTO bids (item_id, bidder_id, bid_amount, status) VALUES (?, ?, ?, 'valid')"
            );
            $insertStmt->execute([$targetItemId, $bidderId, $amount]);
            $bidId = (int)$pdo->lastInsertId();

            $updateStmt = $pdo->prepare(
                'UPDATE auction_items SET current_highest_bid = ? WHERE id = ?'
            );
            $updateStmt->execute([$amount, $targetItemId]);

            $pdo->commit();

            json_out([
                'id' => $bidId,
                'item_id' => $targetItemId,
                'bidder_id' => $bidderId,
                'bid_amount' => number_format($amount, 2, '.', ''),
                'status' => 'valid',
                'current_highest_bid' => number_format($amount, 2, '.', '')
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