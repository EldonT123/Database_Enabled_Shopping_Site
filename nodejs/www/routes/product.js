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

            // Reviews Section
            html += '<div id="reviews-section">';
            html += '<h2>Customer Reviews</h2>';
            html += '<div id="reviews-content" style="margin: 20px 0;"></div>';
            html += '</div>';

            // Review Submission Form (only if logged in)
            if (req.session.authenticatedUser) {
                html += '<div id="review-form-section">';
                html += '<h3>Leave a Review</h3>';
                html += '<form onsubmit="submitReview(event)">';
                html += '<input type="hidden" id="productIdInput" value="' + product.productId + '">';
                html += '<div class="form-group">';
                html += '<label for="ratingSelect">Rating:</label>';
                html += '<select id="ratingSelect" required>';
                html += '<option value="">Select a rating...</option>';
                html += '<option value="5">⭐⭐⭐⭐⭐ 5 Stars</option>';
                html += '<option value="4">⭐⭐⭐⭐ 4 Stars</option>';
                html += '<option value="3">⭐⭐⭐ 3 Stars</option>';
                html += '<option value="2">⭐⭐ 2 Stars</option>';
                html += '<option value="1">⭐ 1 Star</option>';
                html += '</select>';
                html += '</div>';
                html += '<div class="form-group">';
                html += '<label for="reviewComment">Comment:</label>';
                html += '<textarea id="reviewComment" required rows="4" placeholder="Share your thoughts about this product..."></textarea>';
                html += '</div>';
                html += '<button type="submit" class="btn btn-primary">Submit Review</button>';
                html += '</form>';
                html += '</div>';
            } else {
                html += '<div style="background: #f7fafc; padding: 20px; border-radius: 10px; margin: 30px 0;">';
                html += '<p><strong>Want to leave a review?</strong> <a href="/login" style="color: #667eea; font-weight: 600;">Log in</a> to share your thoughts about this product.</p>';
                html += '</div>';
            }

            // JavaScript to load and submit reviews
            html += '<script>';
            html += 'function loadReviews() {';
            html += '  fetch("/api/reviews/product/' + product.productId + '")';
            html += '    .then(r => r.json())';
            html += '    .then(data => {';
            html += '      let content = "";';
            html += '      if (data.review) {';
            html += '        let r = data.review;';
            html += '        content += "<div style=\\"border: 1px solid #e2e8f0; padding: 15px; border-radius: 10px;\\">";';
            html += '        content += "<strong>" + r.firstName + " " + r.lastName + "</strong> ";';
            html += '        for (let i = 0; i < r.reviewRating; i++) content += "⭐";';
            html += '        content += "<br><small style=\\"color: #666;\\">" + new Date(r.reviewDate).toLocaleDateString() + "</small><br>";';
            html += '        content += "<p>" + r.reviewComment + "</p>";';
            html += '        content += "</div>";';
            html += '        ';
            html += '        if (data.ratingsSummary && data.ratingsSummary.length > 0) {';
            html += '          content += "<div style=\\"margin-top: 20px; padding: 15px; background: #f7fafc; border-radius: 10px;\\">";';
            html += '          content += "<strong>All Ratings Summary:</strong><br>";';
            html += '          data.ratingsSummary.forEach(item => {';
            html += '            content += item.reviewRating + " ⭐ : " + item.count + " review" + (item.count !== 1 ? "s" : "") + "<br>";';
            html += '          });';
            html += '          content += "</div>";';
            html += '        }';
            html += '      } else {';
            html += '        content = "<p style=\\"color: #666; font-style: italic;\\">No reviews yet. Be the first to review this product!</p>";';
            html += '      }';
            html += '      document.getElementById("reviews-content").innerHTML = content;';
            html += '    })';
            html += '    .catch(err => console.error("Error loading reviews:", err));';
            html += '}';
            html += '';
            html += 'function submitReview(e) {';
            html += '  e.preventDefault();';
            html += '  fetch("/api/reviews/submit", {';
            html += '    method: "POST",';
            html += '    headers: {"Content-Type": "application/json"},';
            html += '    body: JSON.stringify({';
            html += '      productId: document.getElementById("productIdInput").value,';
            html += '      rating: document.getElementById("ratingSelect").value,';
            html += '      comment: document.getElementById("reviewComment").value';
            html += '    })';
            html += '  })';
            html += '  .then(r => r.json())';
            html += '  .then(data => {';
            html += '    if (data.success) {';
            html += '      alert(data.message);';
            html += '      document.getElementById("ratingSelect").value = "";';
            html += '      document.getElementById("reviewComment").value = "";';
            html += '      loadReviews();';
            html += '    } else {';
            html += '      alert(data.message);';
            html += '    }';
            html += '  })';
            html += '  .catch(err => {';
            html += '    console.error("Error:", err);';
            html += '    alert("Error submitting review");';
            html += '  });';
            html += '}';
            html += '';
            html += 'loadReviews();';
            html += '</script>';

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