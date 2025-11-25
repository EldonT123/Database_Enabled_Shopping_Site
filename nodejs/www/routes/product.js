const express = require('express');
const router = express.Router();
const sql = require('mssql');

router.get('/', function(req, res, next) {
    (async function() {
        try {
            let productId = req.query.id;

            if (!productId || isNaN(productId)) {
                res.render('product', {
                    title: 'THE BEST Grocery - Product',
                    content: '<div class="card"><div class="alert alert-error"><p>Invalid product ID.</p></div><a href="listprod" class="btn btn-primary">Back to Products</a></div>'
                });
                return;
            }

            let pool = await sql.connect(dbConfig);

            let productQuery = `SELECT p.productId, p.productName, p.productPrice, p.productDesc,
                                       p.productImageURL, p.productImage, c.categoryName
                                FROM product p
                                JOIN category c ON p.categoryId = c.categoryId
                                WHERE p.productId = @productId`;

            let result = await pool.request()
                .input('productId', sql.Int, productId)
                .query(productQuery);

            if (result.recordset.length === 0) {
                res.render('product', {
                    title: 'THE BEST Grocery - Product',
                    content: '<div class="card"><div class="alert alert-error"><p>Product not found.</p></div><a href="listprod" class="btn btn-primary">Back to Products</a></div>'
                });
                return;
            }

            let product = result.recordset[0];
            let html = '<div class="card">';

            html += '<h1 class="form-title">' + product.productName + '</h1>';

            if (product.productImageURL) {
                html += '<div style="text-align: center; margin-bottom: 30px;">';
                html += '<img src="' + product.productImageURL + '" alt="' + product.productName + '" style="max-width: 400px; border-radius: 10px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">';
                html += '</div>';
            } else if (product.productImage) {
                html += '<div style="text-align: center; margin-bottom: 30px;">';
                html += '<img src="/displayImage?id=' + product.productId + '" alt="' + product.productName + '" style="max-width: 400px; border-radius: 10px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">';
                html += '</div>';
            }

            html += '<div class="info-box">';
            html += '<h3>Product Details</h3>';
            html += '</div>';

            html += '<div class="table-container">';
            html += '<table class="styled-table">';
            html += '<tr><td style="font-weight: 600; width: 30%;">Product ID</td><td>' + product.productId + '</td></tr>';
            html += '<tr><td style="font-weight: 600;">Category</td><td>' + product.categoryName + '</td></tr>';
            html += '<tr><td style="font-weight: 600;">Price</td><td style="font-size: 1.3rem; color: #667eea; font-weight: 700;">$' + product.productPrice.toFixed(2) + '</td></tr>';
            if (product.productDesc) {
                html += '<tr><td style="font-weight: 600;">Description</td><td>' + product.productDesc + '</td></tr>';
            }
            html += '</table>';
            html += '</div>';

            let addCartLink = '/addcart?id=' + product.productId +
                             '&name=' + encodeURIComponent(product.productName) +
                             '&price=' + product.productPrice.toFixed(2);

            html += '<div class="action-buttons">';
            html += '<a href="' + addCartLink + '" class="btn btn-primary">Add to Cart</a>';
            html += '<a href="listprod" class="btn btn-reset">Continue Shopping</a>';
            html += '</div>';

            html += '</div>';

            res.render('product', {
                title: 'THE BEST Grocery - ' + product.productName,
                content: html
            });

        } catch(err) {
            console.dir(err);
            res.render('product', {
                title: 'THE BEST Grocery - Product',
                content: '<div class="card"><div class="alert alert-error"><p>Error: ' + err + '</p></div><a href="listprod" class="btn btn-primary">Back to Products</a></div>'
            });
        }
    })();
});

module.exports = router;
