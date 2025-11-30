const express = require('express');
const router = express.Router();
const sql = require('mssql');

router.get('/', function(req, res, next) {
    (async () => {
        try {
            // Save cart to database before logging out
            if (req.session.authenticatedUser && req.session.productList && Object.keys(req.session.productList).length > 0) {
                await saveCartToDatabase(req);
            }
        } catch(err) {
            console.error('Error saving cart on logout:', err);
            // Continue with logout even if cart save fails
        }

        // Destroy session
        req.session.destroy(function(err) {
            if (err) {
                console.error('Error destroying session:', err);
            }
            res.redirect("/");
        });
    })();
});

async function saveCartToDatabase(req) {
    try {
        if (!req.session.customerId || !req.session.productList) {
            return;
        }

        let pool = await sql.connect(dbConfig);
        let customerId = req.session.customerId;
        let productList = req.session.productList;

        // Get or create a pending order (orderId for cart storage)
        let orderCheck = await pool.request()
            .input('customerId', sql.Int, customerId)
            .query(`SELECT orderId FROM ordersummary 
                    WHERE customerId = @customerId AND totalAmount = 0 AND orderDate IS NULL`);

        let orderId;
        if (orderCheck.recordset.length === 0) {
            // Create new cart order
            let orderResult = await pool.request()
                .input('customerId', sql.Int, customerId)
                .input('totalAmount', sql.Decimal(10, 2), 0)
                .query(`INSERT INTO ordersummary (customerId, totalAmount) 
                        OUTPUT inserted.orderId
                        VALUES (@customerId, @totalAmount)`);
            orderId = orderResult.recordset[0].orderId;
        } else {
            orderId = orderCheck.recordset[0].orderId;
            // Clear existing cart items
            await pool.request()
                .input('orderId', sql.Int, orderId)
                .query('DELETE FROM incart WHERE orderId = @orderId');
        }

        // Save cart items to database
        for (let productId in productList) {
            let product = productList[productId];
            if (product) {
                await pool.request()
                    .input('orderId', sql.Int, orderId)
                    .input('productId', sql.Int, product.id)
                    .input('quantity', sql.Int, product.quantity)
                    .input('price', sql.Decimal(10, 2), product.price)
                    .query(`INSERT INTO incart (orderId, productId, quantity, price)
                            VALUES (@orderId, @productId, @quantity, @price)`);
            }
        }

        console.log('Cart saved successfully for customer:', customerId);
    } catch(err) {
        console.error('Error in saveCartToDatabase:', err);
        throw err;
    }
}

module.exports = router;