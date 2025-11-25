const express = require('express');
const router = express.Router();
const sql = require('mssql');
const auth = require('../auth');

router.get('/', function(req, res, next) {
    if (!auth.checkAuthentication(req, res)) {
        return;
    }

    (async function() {
        try {
            let pool = await sql.connect(dbConfig);

            let customerId = req.session.customerId;

            let customerQuery = `SELECT customerId, firstName, lastName, email, phonenum,
                                       address, city, state, postalCode, country, userid
                                FROM customer
                                WHERE customerId = @customerId`;

            let result = await pool.request()
                .input('customerId', sql.Int, customerId)
                .query(customerQuery);

            let html = '<div class="card">';
            html += '<h1 class="form-title">Customer Information</h1>';

            if (result.recordset.length === 0) {
                html += '<div class="alert alert-error">';
                html += '<p>Customer information not found.</p>';
                html += '</div>';
            } else {
                let customer = result.recordset[0];

                html += '<div class="form-container">';
                html += '<div class="form-group">';
                html += '<label class="form-label">Customer ID:</label>';
                html += '<p class="form-value">' + customer.customerId + '</p>';
                html += '</div>';

                html += '<div class="form-group">';
                html += '<label class="form-label">Name:</label>';
                html += '<p class="form-value">' + customer.firstName + ' ' + customer.lastName + '</p>';
                html += '</div>';

                html += '<div class="form-group">';
                html += '<label class="form-label">Username:</label>';
                html += '<p class="form-value">' + customer.userid + '</p>';
                html += '</div>';

                html += '<div class="form-group">';
                html += '<label class="form-label">Email:</label>';
                html += '<p class="form-value">' + (customer.email || 'N/A') + '</p>';
                html += '</div>';

                html += '<div class="form-group">';
                html += '<label class="form-label">Phone:</label>';
                html += '<p class="form-value">' + (customer.phonenum || 'N/A') + '</p>';
                html += '</div>';

                html += '<div class="form-group">';
                html += '<label class="form-label">Address:</label>';
                html += '<p class="form-value">' + (customer.address || 'N/A') + '</p>';
                html += '</div>';

                html += '<div class="form-group">';
                html += '<label class="form-label">City:</label>';
                html += '<p class="form-value">' + (customer.city || 'N/A') + '</p>';
                html += '</div>';

                html += '<div class="form-group">';
                html += '<label class="form-label">State/Province:</label>';
                html += '<p class="form-value">' + (customer.state || 'N/A') + '</p>';
                html += '</div>';

                html += '<div class="form-group">';
                html += '<label class="form-label">Postal Code:</label>';
                html += '<p class="form-value">' + (customer.postalCode || 'N/A') + '</p>';
                html += '</div>';

                html += '<div class="form-group">';
                html += '<label class="form-label">Country:</label>';
                html += '<p class="form-value">' + (customer.country || 'N/A') + '</p>';
                html += '</div>';

                html += '</div>';
            }

            html += '</div>';

            res.render('customer', {
                title: 'THE BEST Grocery - Customer Info',
                content: html
            });
        } catch(err) {
            console.dir(err);
            let html = '<div class="card">';
            html += '<div class="alert alert-error">';
            html += '<p>Error: ' + err + '</p>';
            html += '</div>';
            html += '</div>';
            res.render('customer', {
                title: 'THE BEST Grocery - Customer Info',
                content: html
            });
        }
    })();
});

module.exports = router;
