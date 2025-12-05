const express = require('express');
const router = express.Router();
const sql = require('mssql');
const moment = require('moment');

router.get('/', function(req, res, next) {
    (async function() {
        try {
            let orderId = req.query.orderId;

            let html = '<div class="card">';

            if (!orderId || isNaN(orderId)) {
                html += '<h1 class="form-title">Shipment Error</h1>';
                html += '<div class="alert alert-error">';
                html += '<p>Invalid order id.</p>';
                html += '</div>';
                html += '<a href="/listorder" class="btn btn-primary">View Orders</a>';
                html += '</div>';

                res.render('ship', {
                    title: 'THE BEST Grocery - Shipment',
                    content: html
                });
                return;
            }

            let pool = await sql.connect(dbConfig);

            let orderCheck = await pool.request()
                .input('orderId', sql.Int, orderId)
                .query('SELECT orderId, customerId FROM ordersummary WHERE orderId = @orderId');

            if (orderCheck.recordset.length === 0) {
                html += '<h1 class="form-title">Shipment Error</h1>';
                html += '<div class="alert alert-error">';
                html += '<p>Order #' + orderId + ' does not exist.</p>';
                html += '</div>';
                html += '<a href="/listorder" class="btn btn-primary">View Orders</a>';
                html += '</div>';

                res.render('ship', {
                    title: 'THE BEST Grocery - Shipment',
                    content: html
                });
                return;
            }

            let transaction = new sql.Transaction(pool);
            await transaction.begin();

            try {
                let orderProducts = await transaction.request()
                    .input('orderId', sql.Int, orderId)
                    .query('SELECT productId, quantity FROM orderproduct WHERE orderId = @orderId');

                if (orderProducts.recordset.length === 0) {
                    await transaction.rollback();
                    html += '<h1 class="form-title">Shipment Error</h1>';
                    html += '<div class="alert alert-error">';
                    html += '<p>No products found in order #' + orderId + '.</p>';
                    html += '</div>';
                    html += '<a href="/listorder" class="btn btn-primary">View Orders</a>';
                    html += '</div>';

                    res.render('ship', {
                        title: 'THE BEST Grocery - Shipment',
                        content: html
                    });
                    return;
                }

                let insufficientInventory = [];

                for (let i = 0; i < orderProducts.recordset.length; i++) {
                    let item = orderProducts.recordset[i];
                    let productId = item.productId;
                    let quantityNeeded = item.quantity;

                    let inventoryCheck = await transaction.request()
                        .input('productId', sql.Int, productId)
                        .input('warehouseId', sql.Int, 1)
                        .query('SELECT quantity FROM productinventory WHERE productId = @productId AND warehouseId = @warehouseId');

                    if (inventoryCheck.recordset.length === 0 || inventoryCheck.recordset[0].quantity < quantityNeeded) {
                        let availableQty = inventoryCheck.recordset.length > 0 ? inventoryCheck.recordset[0].quantity : 0;
                        insufficientInventory.push({
                            productId: productId,
                            needed: quantityNeeded,
                            available: availableQty
                        });
                    }
                }

                if (insufficientInventory.length > 0) {
                    await transaction.rollback();

                    html += '<h1 class="form-title">Shipment Failed</h1>';
                    html += '<div class="alert alert-error">';
                    html += '<p>Shipment for order #' + orderId + ' could not be processed due to insufficient inventory:</p>';
                    html += '<ul>';
                    for (let i = 0; i < insufficientInventory.length; i++) {
                        let item = insufficientInventory[i];
                        html += '<li>Product ID ' + item.productId + ': Need ' + item.needed + ', Available ' + item.available + '</li>';
                    }
                    html += '</ul>';
                    html += '</div>';
                    html += '<a href="/listorder" class="btn btn-primary">View Orders</a>';
                    html += '</div>';

                    res.render('ship', {
                        title: 'THE BEST Grocery - Shipment',
                        content: html
                    });
                    return;
                }

                let shipmentDate = new Date().toISOString().slice(0, 19).replace('T', ' ');
                let insertShipment = await transaction.request()
                    .input('shipmentDate', sql.DateTime, shipmentDate)
                    .input('shipmentDesc', sql.VarChar, 'Shipment for order #' + orderId)
                    .input('warehouseId', sql.Int, 1)
                    .query('INSERT INTO shipment (shipmentDate, shipmentDesc, warehouseId) OUTPUT INSERTED.shipmentId VALUES (@shipmentDate, @shipmentDesc, @warehouseId)');

                let shipmentId = insertShipment.recordset[0].shipmentId;

                html += '<h1 class="form-title">Shipment Successful</h1>';
                html += '<div class="alert alert-success">';
                html += '<p>Shipment #' + shipmentId + ' created for order #' + orderId + '</p>';
                html += '</div>';

                html += '<div class="table-container">';
                html += '<table class="styled-table">';
                html += '<thead><tr>';
                html += '<th>Product ID</th>';
                html += '<th>Quantity Shipped</th>';
                html += '<th>Previous Inventory</th>';
                html += '<th>New Inventory</th>';
                html += '</tr></thead>';
                html += '<tbody>';

                for (let i = 0; i < orderProducts.recordset.length; i++) {
                    let item = orderProducts.recordset[i];
                    let productId = item.productId;
                    let quantityShipped = item.quantity;

                    let inventoryBefore = await transaction.request()
                        .input('productId', sql.Int, productId)
                        .input('warehouseId', sql.Int, 1)
                        .query('SELECT quantity FROM productinventory WHERE productId = @productId AND warehouseId = @warehouseId');

                    let previousQty = inventoryBefore.recordset[0].quantity;

                    await transaction.request()
                        .input('productId', sql.Int, productId)
                        .input('warehouseId', sql.Int, 1)
                        .input('quantity', sql.Int, quantityShipped)
                        .query('UPDATE productinventory SET quantity = quantity - @quantity WHERE productId = @productId AND warehouseId = @warehouseId');

                    let newQty = previousQty - quantityShipped;

                    html += '<tr>';
                    html += '<td>' + productId + '</td>';
                    html += '<td>' + quantityShipped + '</td>';
                    html += '<td>' + previousQty + '</td>';
                    html += '<td>' + newQty + '</td>';
                    html += '</tr>';
                }

                html += '</tbody>';
                html += '</table>';
                html += '</div>';

                await transaction.commit();

                html += '<div class="centered-actions">';
                html += '<a href="/userorders" class="btn btn-primary">View My Orders</a>';
                html += '<a href="/listprod" class="btn btn-secondary">Continue Shopping</a>';
                html += '</div>';

                html += '</div>';

                res.render('ship', {
                    title: 'THE BEST Grocery - Shipment',
                    content: html
                });

            } catch(err) {
                await transaction.rollback();
                throw err;
            }

        } catch(err) {
            console.dir(err);
            let html = '<div class="card">';
            html += '<h1 class="form-title">Shipment Error</h1>';
            html += '<div class="alert alert-error">';
            html += '<p>Error processing shipment: ' + err + '</p>';
            html += '</div>';
            html += '<a href="/listorder" class="btn btn-primary">View Orders</a>';
            html += '</div>';

            res.render('ship', {
                title: 'THE BEST Grocery - Shipment',
                content: html
            });
        }
    })();
});

module.exports = router;
