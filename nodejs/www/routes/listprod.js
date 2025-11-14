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

            let html = '<div style="background: white; border-radius: 20px; padding: 40px; box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);">';
            html += '<h1 style="color: #2d3748; font-size: 2rem; margin-bottom: 30px;">Search for Products</h1>';

            html += '<form method="get" action="listprod" style="margin-bottom: 30px;">';
            html += '<div style="display: flex; gap: 10px; flex-wrap: wrap; align-items: center;">';
            html += '<input type="text" name="productName" size="50" placeholder="Enter product name" style="flex: 1; min-width: 200px; padding: 12px 20px; border: 2px solid #e2e8f0; border-radius: 50px; font-size: 1rem; outline: none; transition: border-color 0.3s;" value="' + (name || '') + '">';
            html += '<select name="categoryId" style="padding: 12px 20px; border: 2px solid #e2e8f0; border-radius: 50px; font-size: 1rem; outline: none; background: white; cursor: pointer; min-width: 150px;">';
            html += '<option value="">All Categories</option>';
            for (let i = 0; i < categoryResults.recordset.length; i++) {
                let cat = categoryResults.recordset[i];
                let selected = categoryId == cat.categoryId ? ' selected' : '';
                html += '<option value="' + cat.categoryId + '"' + selected + '>' + cat.categoryName + '</option>';
            }
            html += '</select>';
            html += '<button type="submit" style="padding: 12px 30px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; border: none; border-radius: 50px; font-size: 1rem; font-weight: 600; cursor: pointer; transition: all 0.3s;">Search</button>';
            html += '<button type="reset" onclick="window.location.href=\'/listprod\'" style="padding: 12px 30px; background: #e2e8f0; color: #2d3748; border: none; border-radius: 50px; font-size: 1rem; font-weight: 600; cursor: pointer; transition: all 0.3s;">Reset</button>';
            html += '</div>';
            html += '</form>';

            if (results.recordset.length === 0) {
                html += '<h2 style="color: #718096; text-align: center; margin-top: 40px;">No products found.</h2>';
            } else {
                html += '<h2 style="color: #2d3748; margin-bottom: 20px;">Products</h2>';
                html += '<div style="overflow-x: auto;">';
                html += '<table style="width: 100%; border-collapse: collapse; background: white; border-radius: 10px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">';
                html += '<tr style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white;">';
                html += '<th style="padding: 15px; text-align: left; font-weight: 600;">Product Name</th>';
                html += '<th style="padding: 15px; text-align: left; font-weight: 600;">Category</th>';
                html += '<th style="padding: 15px; text-align: left; font-weight: 600;">Price</th>';
                html += '<th style="padding: 15px; text-align: left; font-weight: 600;">Action</th>';
                html += '</tr>';

                for (let i = 0; i < results.recordset.length; i++) {
                    let product = results.recordset[i];

                    let price = product.productPrice;
                    if (price != null) {
                        price = price.toFixed(2);
                    }

                    let addCartLink = 'addcart?id=' + product.productId +
                                     '&name=' + encodeURIComponent(product.productName) +
                                     '&price=' + price;

                    let rowStyle = i % 2 === 0 ? 'background: #f7fafc;' : 'background: white;';
                    html += '<tr style="' + rowStyle + ' transition: background 0.3s;" onmouseover="this.style.background=\'#edf2f7\'" onmouseout="this.style.background=\'' + (i % 2 === 0 ? '#f7fafc' : 'white') + '\'">';
                    html += '<td style="padding: 15px; border-top: 1px solid #e2e8f0;">' + product.productName + '</td>';
                    html += '<td style="padding: 15px; border-top: 1px solid #e2e8f0;">' + product.categoryName + '</td>';
                    html += '<td style="padding: 15px; border-top: 1px solid #e2e8f0; font-weight: 600; color: #2d3748;">$' + price + '</td>';
                    html += '<td style="padding: 15px; border-top: 1px solid #e2e8f0;"><a href="' + addCartLink + '" style="color: #667eea; text-decoration: none; font-weight: 600; transition: color 0.3s;">Add to Cart</a></td>';
                    html += '</tr>';
                }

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
            res.render('listprod', {
                title: 'THE BEST Grocery - Products',
                content: '<p style="color: red;">Error: ' + err + '</p>'
            });
        }
    })();
});

module.exports = router;
