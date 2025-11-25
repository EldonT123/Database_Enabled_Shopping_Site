const express = require('express');
const router = express.Router();
const sql = require('mssql');

router.get('/', function(req, res, next) {
    let name = req.query.productName;
    let categoryId = req.query.categoryId;

    (async function() {
        try {
            let pool = await sql.connect(dbConfig);

            let categoryQuery = "SELECT categoryId, categoryName FROM category ORDER BY categoryName";
            let categoryResults = await pool.request().query(categoryQuery);

            let productQuery;
            let request = pool.request();

            let whereClauses = [];
            if (name && name.trim() !== '') {
                whereClauses.push("p.productName LIKE @productName");
                request.input('productName', sql.VarChar, '%' + name + '%');
            }
            if (categoryId && categoryId.trim() !== '') {
                whereClauses.push("p.categoryId = @categoryId");
                request.input('categoryId', sql.Int, categoryId);
            }

            if (whereClauses.length > 0) {
                productQuery = "SELECT p.productId, p.productName, p.productPrice, c.categoryName FROM product p JOIN category c ON p.categoryId = c.categoryId WHERE " + whereClauses.join(' AND ');
            } else {
                productQuery = "SELECT p.productId, p.productName, p.productPrice, c.categoryName FROM product p JOIN category c ON p.categoryId = c.categoryId";
            }

            let results = await request.query(productQuery);

            let html = '<div class="card">';
            html += '<h1 class="form-title">Search for Products</h1>';

            html += '<form method="get" action="listprod" class="search-form">';
            html += '<div class="search-form-fields">';
            html += '<input type="text" name="productName" size="50" placeholder="Enter product name" class="form-input" value="' + (name || '') + '">';
            html += '<select name="categoryId" class="form-select">';
            html += '<option value="">All Categories</option>';
            for (let i = 0; i < categoryResults.recordset.length; i++) {
                let cat = categoryResults.recordset[i];
                let selected = categoryId == cat.categoryId ? ' selected' : '';
                html += '<option value="' + cat.categoryId + '"' + selected + '>' + cat.categoryName + '</option>';
            }
            html += '</select>';
            html += '<button type="submit" class="btn">Search</button>';
            html += '<button type="reset" onclick="window.location.href=\'/listprod\'" class="btn btn-reset">Reset</button>';
            html += '</div>';
            html += '</form>';

            if (results.recordset.length === 0) {
                html += '<h2 class="empty-message">No products found.</h2>';
            } else {
                html += '<h2>Products</h2>';
                html += '<div class="table-container">';
                html += '<table class="styled-table">';
                html += '<thead><tr>';
                html += '<th>Product Name</th>';
                html += '<th>Category</th>';
                html += '<th>Price</th>';
                html += '<th>Action</th>';
                html += '</tr></thead>';
                html += '<tbody>';

                for (let i = 0; i < results.recordset.length; i++) {
                    let product = results.recordset[i];

                    let price = product.productPrice;
                    if (price != null) {
                        price = price.toFixed(2);
                    }

                    let addCartLink = 'addcart?id=' + product.productId +
                                     '&name=' + encodeURIComponent(product.productName) +
                                     '&price=' + price;

                    let productLink = 'product?id=' + product.productId;

                    html += '<tr>';
                    html += '<td><a href="' + productLink + '">' + product.productName + '</a></td>';
                    html += '<td>' + product.categoryName + '</td>';
                    html += '<td class="price-text">$' + price + '</td>';
                    html += '<td><a href="' + addCartLink + '">Add to Cart</a></td>';
                    html += '</tr>';
                }

                html += '</tbody>';
                html += '</table>';
                html += '</div>';
            }

            html += '</div>';

            res.render('listprod', {
                title: 'THE BEST Grocery - Products',
                content: html
            });
        } catch(err) {
            console.dir(err);
            let html = '<div class="card">';
            html += '<div class="alert alert-error">';
            html += '<p>Error: ' + err + '</p>';
            html += '</div>';
            html += '</div>';
            res.render('listprod', {
                title: 'THE BEST Grocery - Products',
                content: html
            });
        }
    })();
});

module.exports = router;
