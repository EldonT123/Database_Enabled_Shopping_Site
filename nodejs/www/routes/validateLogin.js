const express = require('express');
const router = express.Router();
const auth = require('../auth');
const sql = require('mssql');

router.post('/', function(req, res) {
    // Have to preserve async context since we make an async call
    // to the database in the validateLogin function.
    (async () => {
        let authenticatedUser = await validateLogin(req);
        if (authenticatedUser) {
            // Load cart from database after successful login
            await loadCartFromDatabase(req);
            res.redirect("/");
        } else {
            res.redirect("/login");
        }
     })();
});

async function validateLogin(req) {
    if (!req.body || !req.body.username || !req.body.password) {
        return false;
    }

    let username = req.body.username;
    let password = req.body.password;
    let authenticatedUser =  await (async function() {
        try {
            let pool = await sql.connect(dbConfig);

            let sqlQuery = "SELECT customerId, firstName, lastName, userid FROM customer WHERE userid = @username AND password = @password";

            let result = await pool.request()
                .input('username', sql.VarChar, username)
                .input('password', sql.VarChar, password)
                .query(sqlQuery);

            if (result.recordset.length > 0) {
                let customer = result.recordset[0];
                req.session.authenticatedUser = customer.userid;
                req.session.customerId = customer.customerId;
                req.session.firstName = customer.firstName;
                req.session.lastName = customer.lastName;
                req.session.productList = {};  // Initialize empty cart
                return customer.userid;
            }

            return false;
        } catch(err) {
            console.dir(err);
            return false;
        }
    })();

    return authenticatedUser;
}

async function loadCartFromDatabase(req) {
    try {
        if (!req.session.customerId) {
            return;
        }

        let pool = await sql.connect(dbConfig);

        // Get cart order (ordersummary with totalAmount = 0 and no orderDate)
        let orderResult = await pool.request()
            .input('customerId', sql.Int, req.session.customerId)
            .query(`SELECT orderId FROM ordersummary 
                    WHERE customerId = @customerId AND totalAmount = 0 AND orderDate IS NULL`);

        if (orderResult.recordset.length === 0) {
            return;
        }

        let orderId = orderResult.recordset[0].orderId;

        // Get cart items from incart table
        let itemsResult = await pool.request()
            .input('orderId', sql.Int, orderId)
            .query(`SELECT productId, quantity, price FROM incart WHERE orderId = @orderId`);

        // Get product names from product table
        let cart = {};
        for (let i = 0; i < itemsResult.recordset.length; i++) {
            let item = itemsResult.recordset[i];
            let productId = item.productId;

            // Get product name
            let productResult = await pool.request()
                .input('productId', sql.Int, productId)
                .query('SELECT productName FROM product WHERE productId = @productId');

            if (productResult.recordset.length > 0) {
                let productName = productResult.recordset[0].productName;
                cart[productId] = {
                    id: productId,
                    name: productName,
                    quantity: item.quantity,
                    price: item.price
                };
            }
        }

        req.session.productList = cart;
    } catch(err) {
        console.error('Error loading cart from database:', err);
        // Silently fail - cart will be empty if there's an error
    }
}

module.exports = router;