const express = require('express');
const router = express.Router();
const sql = require('mssql');

// Get reviews for a product with rating summary
router.get('/product/:productId', function(req, res, next) {
    let productId = req.params.productId;
    
    (async function() {
        try {
            let pool = await sql.connect(dbConfig);
            
            // Get one review to display
            let reviewResult = await pool.request()
                .input('productId', sql.Int, productId)
                .query(`SELECT TOP 1 r.reviewId, r.reviewRating, r.reviewDate, r.reviewComment, c.firstName, c.lastName
                        FROM review r
                        JOIN customer c ON r.customerId = c.customerId
                        WHERE r.productId = @productId
                        ORDER BY r.reviewDate DESC`);
            
            // Get review summary (count by rating)
            let summaryResult = await pool.request()
                .input('productId', sql.Int, productId)
                .query(`SELECT reviewRating, COUNT(*) as count
                        FROM review
                        WHERE productId = @productId
                        GROUP BY reviewRating
                        ORDER BY reviewRating DESC`);
            
            let response = {
                success: true,
                review: reviewResult.recordset.length > 0 ? reviewResult.recordset[0] : null,
                ratingsSummary: summaryResult.recordset
            };
            
            res.json(response);
        } catch(err) {
            console.error('Error fetching reviews:', err);
            res.json({ success: false, message: 'Error fetching reviews' });
        }
    })();
});

// Submit a review (requires login)
router.post('/submit', function(req, res, next) {
    if (!req.session.authenticatedUser) {
        return res.json({ success: false, message: 'You must be logged in to review products.' });
    }
    
    let productId = req.body.productId;
    let rating = req.body.rating;
    let comment = req.body.comment;
    
    if (!productId || !rating || !comment) {
        return res.json({ success: false, message: 'All fields are required.' });
    }
    
    if (rating < 1 || rating > 5) {
        return res.json({ success: false, message: 'Rating must be between 1 and 5.' });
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
            
            // Check if user has purchased this product
            let purchaseCheck = await pool.request()
                .input('customerId', sql.Int, customerId)
                .input('productId', sql.Int, productId)
                .query(`SELECT COUNT(*) as count FROM orderproduct op
                        JOIN ordersummary os ON op.orderId = os.orderId
                        WHERE os.customerId = @customerId AND op.productId = @productId`);
            
            if (purchaseCheck.recordset[0].count === 0) {
                return res.json({ success: false, message: 'You can only review products you have purchased.' });
            }
            
            // Check if user already has a review for this product
            let duplicateCheck = await pool.request()
                .input('customerId', sql.Int, customerId)
                .input('productId', sql.Int, productId)
                .query('SELECT reviewId FROM review WHERE customerId = @customerId AND productId = @productId');
            
            if (duplicateCheck.recordset.length > 0) {
                return res.json({ success: false, message: 'You have already reviewed this product. You can only submit one review per product.' });
            }
            
            // Insert review
            await pool.request()
                .input('productId', sql.Int, productId)
                .input('customerId', sql.Int, customerId)
                .input('rating', sql.Int, rating)
                .input('comment', sql.VarChar, comment)
                .input('reviewDate', sql.DateTime, new Date())
                .query(`INSERT INTO review (productId, customerId, reviewRating, reviewComment, reviewDate)
                        VALUES (@productId, @customerId, @rating, @comment, @reviewDate)`);
            
            res.json({ success: true, message: 'Review submitted successfully!' });
        } catch(err) {
            console.error('Error submitting review:', err);
            res.json({ success: false, message: 'Error submitting review.' });
        }
    })();
});

module.exports = router;