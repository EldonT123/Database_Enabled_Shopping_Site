const express = require('express');
const router = express.Router();
const sql = require('mssql');

// Save cart to database (called on logout)
router.post('/save', function(req, res, next) {
    if (!req.session.authenticatedUser) {
        return res.json({ success: false, message: 'User not authenticated.' });
    }
    
    (async function() {
        try {
            let pool = await sql.connect(dbConfig);
            
            // Get customer ID
            let customerResult = await pool.request()
                .input('userid', sql.VarChar, req.session.authenticatedUser)
                .query('SELECT customerId FROM customer WHERE userid = @userid');
            
            if (customerResult.recordset.length === 0) {
                return res.json({ success: false, message: 'Customer not found.' });
            }
            
            let customerId = customerResult.recordset[0].customerId;
            
            // Get or create a pending order (orderId = 0 for cart)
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
            if (req.session.productList && Object.keys(req.session.productList).length > 0) {
                for (let productId in req.session.productList) {
                    let product = req.session.productList[productId];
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
            }
            
            res.json({ success: true, message: 'Cart saved successfully.' });
        } catch(err) {
            console.error('Error saving cart:', err);
            res.json({ success: false, message: 'Error saving cart.' });
        }
    })();
});

// Load cart from database (called on login)
router.get('/load', function(req, res, next) {
    if (!req.session.authenticatedUser) {
        return res.json({ success: false, message: 'User not authenticated.' });
    }
    
    (async function() {
        try {
            let pool = await sql.connect(dbConfig);
            
            // Get customer ID
            let customerResult = await pool.request()
                .input('userid', sql.VarChar, req.session.authenticatedUser)
                .query('SELECT customerId FROM customer WHERE userid = @userid');
            
            if (customerResult.recordset.length === 0) {
                return res.json({ success: false, message: 'Customer not found.' });
            }
            
            let customerId = customerResult.recordset[0].customerId;
            
            // Get cart order
            let orderResult = await pool.request()
                .input('customerId', sql.Int, customerId)
                .query(`SELECT orderId FROM ordersummary 
                        WHERE customerId = @customerId AND totalAmount = 0 AND orderDate IS NULL`);
            
            if (orderResult.recordset.length === 0) {
                return res.json({ success: true, cart: {} });
            }
            
            let orderId = orderResult.recordset[0].orderId;
            
            // Get cart items
            let itemsResult = await pool.request()
                .input('orderId', sql.Int, orderId)
                .query(`SELECT productId, quantity, price FROM incart WHERE orderId = @orderId`);
            
            let cart = {};
            for (let i = 0; i < itemsResult.recordset.length; i++) {
                let item = itemsResult.recordset[i];
                let productId = item.productId;
                
                cart[productId] = {
                    id: productId,
                    quantity: item.quantity,
                    price: item.price
                };
            }
            
            req.session.productList = cart;
            res.json({ success: true, cart: cart });
        } catch(err) {
            console.error('Error loading cart:', err);
            res.json({ success: false, message: 'Error loading cart.' });
        }
    })();
});

// Update quantity
router.post('/updatequantity', function(req, res, next) {
    let productId = req.body.productId;
    let quantity = parseInt(req.body.quantity);
    
    if (!productId || !quantity || quantity < 1) {
        return res.json({ success: false, message: 'Invalid product ID or quantity.' });
    }
    
    if (!req.session.productList || !req.session.productList[productId]) {
        return res.json({ success: false, message: 'Product not in cart.' });
    }
    
    req.session.productList[productId].quantity = quantity;
    
    // Calculate new total
    let total = 0;
    for (let id in req.session.productList) {
        let product = req.session.productList[id];
        if (product) {
            total += Number(product.quantity) * Number(product.price);
        }
    }
    
    res.json({ 
        success: true, 
        message: 'Quantity updated.',
        total: total.toFixed(2)
    });
});

module.exports = router;