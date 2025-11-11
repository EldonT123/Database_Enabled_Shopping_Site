const express = require('express');
const router = express.Router();
const sql = require('mssql');

router.get('/', function(req, res, next) {
    res.setHeader('Content-Type', 'text/html');
    res.write("<title>YOUR NAME Grocery</title>");
    res.write("<h1>Search for Products</h1>");

    // Get the product name to search for
    let name = req.query.productName;
    
    (async function() {
        try {
            // Create connection
            let pool = await sql.connect(dbConfig);
            
            // Build query based on whether a search term was provided
            let productQuery;
            let request = pool.request();
            
            if (name && name.trim() !== '') {
                // If search term provided, filter by product name
                productQuery = "SELECT productId, productName, productPrice FROM product WHERE productName LIKE @productName";
                request.input('productName', sql.VarChar, '%' + name + '%');
            } else {
                // If no search term, show all products
                productQuery = "SELECT productId, productName, productPrice FROM product";
            }
            
            let results = await request.query(productQuery);
            
            // Display search form
            res.write('<form method="get" action="listprod">');
            res.write('<input type="text" name="productName" size="50" placeholder="Enter product name">');
            res.write('<input type="submit" value="Search">');
            res.write('<input type="reset" value="Reset">');
            res.write('</form>');
            res.write('<hr>');
            
            // Display results
            if (results.recordset.length === 0) {
                res.write('<h2>No products found.</h2>');
            } else {
                res.write('<h2>Products</h2>');
                res.write('<table border="1">');
                res.write('<tr><th>Product Name</th><th>Price</th><th>Add to Cart</th></tr>');
                
                for (let i = 0; i < results.recordset.length; i++) {
                    let product = results.recordset[i];
                    
                    // Format price as currency
                    let price = product.productPrice;
                    if (price != null) {
                        price = price.toFixed(2);
                    }
                    
                    // Create the add to cart link
                    let addCartLink = 'addcart?id=' + product.productId + 
                                     '&name=' + encodeURIComponent(product.productName) + 
                                     '&price=' + price;
                    
                    res.write('<tr>');
                    res.write('<td>' + product.productName + '</td>');
                    res.write('<td>$' + price + '</td>');
                    res.write('<td><a href="' + addCartLink + '">Add to Cart</a></td>');
                    res.write('</tr>');
                }
                
                res.write('</table>');
            }
            
            res.end();
        } catch(err) {
            console.dir(err);
            res.write('<p>Error: ' + err + '</p>');
            res.end();
        }
    })();
});

module.exports = router;