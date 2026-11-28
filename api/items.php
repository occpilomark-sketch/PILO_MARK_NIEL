<?php
// CRUD endpoint: /api/items.php
// GET            -> list all auction items (or single item with ?id=1)
// POST   {...}   -> create a new auction item
// PUT    ?id=1   -> update an existing auction item
// DELETE ?id=1   -> delete an auction item

require __DIR__ . '/db.php';

$method = $_SERVER['REQUEST_METHOD'];
$id = isset($_GET['id']) ? (int)$_GET['id'] : null;

switch ($method) {
    case 'GET':
        if ($id) {
            $stmt = db()->prepare('SELECT * FROM auction_items WHERE id = ?');
            $stmt->execute([$id]);
            $item = $stmt->fetch();
            if (!$item) {
                json_out(['error' => 'Item not found'], 404);
            }
            json_out($item);
        }

        $stmt = db()->query('SELECT * FROM auction_items ORDER BY id DESC');
        json_out($stmt->fetchAll());
        break;

    case 'POST':
        $data = json_in();
        $title = trim((string)($data['title'] ?? ''));
        $description = trim((string)($data['description'] ?? ''));
        $startingPrice = isset($data['starting_price']) ? (float)$data['starting_price'] : 0;
        $status = trim((string)($data['status'] ?? 'open'));

        if ($title === '' || mb_strlen($title) > 200) {
            json_out(['error' => 'Title is required (max 200 characters)'], 422);
        }
        if ($startingPrice <= 0) {
            json_out(['error' => 'Starting price must be greater than 0'], 422);
        }

        $stmt = db()->prepare(
            'INSERT INTO auction_items (title, description, starting_price, current_price, status) VALUES (?, ?, ?, ?, ?)'
        );
        $stmt->execute([$title, $description, $startingPrice, $startingPrice, $status]);

        json_out([
            'id' => (int)db()->lastInsertId(),
            'title' => $title,
            'description' => $description,
            'starting_price' => $startingPrice,
            'current_price' => $startingPrice,
            'status' => $status
        ], 201);
        break;

    case 'PUT':
        if (!$id) {
            json_out(['error' => 'Missing id'], 400);
        }

        $data = json_in();
        $title = trim((string)($data['title'] ?? ''));
        $description = trim((string)($data['description'] ?? ''));
        $status = trim((string)($data['status'] ?? 'open'));

        if ($title === '' || mb_strlen($title) > 200) {
            json_out(['error' => 'Title is required (max 200 characters)'], 422);
        }

        $stmt = db()->prepare('UPDATE auction_items SET title = ?, description = ?, status = ? WHERE id = ?');
        $stmt->execute([$title, $description, $status, $id]);

        if ($stmt->rowCount() === 0) {
            json_out(['error' => 'Item not found or no changes made'], 404);
        }

        json_out(['ok' => true, 'id' => $id, 'title' => $title, 'status' => $status]);
        break;

    case 'DELETE':
        if (!$id) {
            json_out(['error' => 'Missing id'], 400);
        }

        $stmt = db()->prepare('DELETE FROM auction_items WHERE id = ?');
        $stmt->execute([$id]);

        if ($stmt->rowCount() === 0) {
            json_out(['error' => 'Item not found'], 404);
        }

        json_out(['ok' => true, 'deleted_id' => $id]);
        break;

    default:
        json_out(['error' => 'Method not allowed'], 405);
}