const express = require('express');
const router = express.Router();
const auth = require('../auth');
const sql = require('mssql');

router.get('/', function(req, res, next) {
    if (!auth.checkAuthentication(req, res)) {
        return;
    }

    (async function() {
        try {
            let pool = await sql.connect(dbConfig);

            let salesQuery = `SELECT CAST(orderDate AS DATE) as orderDay,
                                    SUM(totalAmount) as dailyTotal
                             FROM ordersummary
                             GROUP BY CAST(orderDate AS DATE)
                             ORDER BY orderDay DESC`;

            let result = await pool.request().query(salesQuery);

            let html = '<div class="card">';
            html += '<h1 class="form-title">Administrator Sales Report</h1>';

            if (result.recordset.length === 0) {
                html += '<h2 class="empty-message">No sales data found.</h2>';
            } else {
                html += '<div class="table-container">';
                html += '<table class="styled-table">';
                html += '<thead><tr>';
                html += '<th>Order Date</th>';
                html += '<th>Total Sales</th>';
                html += '</tr></thead>';
                html += '<tbody>';

                for (let i = 0; i < result.recordset.length; i++) {
                    let row = result.recordset[i];
                    let orderDay = new Date(row.orderDay).toISOString().split('T')[0];
                    let total = row.dailyTotal ? row.dailyTotal.toFixed(2) : '0.00';

                    html += '<tr>';
                    html += '<td>' + orderDay + '</td>';
                    html += '<td class="price-text">$' + total + '</td>';
                    html += '</tr>';
                }

                html += '</tbody>';
                html += '</table>';
                html += '</div>';
            }

            html += '</div>';

            res.render('admin', {
                title: 'THE BEST Grocery - Admin',
                content: html
            });
        } catch(err) {
            console.dir(err);
            let html = '<div class="card">';
            html += '<div class="alert alert-error">';
            html += '<p>Error: ' + err + '</p>';
            html += '</div>';
            html += '</div>';
            res.render('admin', {
                title: 'THE BEST Grocery - Admin',
                content: html
            });
        }
    })();
});

module.exports = router;