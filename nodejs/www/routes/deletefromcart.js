const express = require('express');
const router = express.Router();

router.get('/', function(req, res, next) {
    try {
        res.setHeader('Content-Type', 'application/json');
        
        // Get product ID from query parameter
        let productId = req.query.id;
        
        console.log('Delete request received for product ID:', productId);
        
        if (!productId) {
            console.log('No product ID provided');
            return res.status(400).json({ success: false, message: 'No product ID provided' });
        }
        
        // Check if cart exists in session
        if (!req.session.productList) {
            console.log('Cart is empty in session');
            return res.status(400).json({ success: false, message: 'Cart is empty' });
        }
        
        // Check if product exists in cart
        if (!req.session.productList[productId]) {
            console.log('Product not found in cart. Available products:', Object.keys(req.session.productList));
            return res.status(400).json({ success: false, message: 'Product not found in cart' });
        }
        
        // Delete the product from the cart
        delete req.session.productList[productId];
        console.log('Product deleted. Remaining products:', Object.keys(req.session.productList));
        
        // Calculate new total
        let total = 0;
        for (let id in req.session.productList) {
            let product = req.session.productList[id];
            if (product) {
                let subtotal = Number(product.quantity) * Number(product.price);
                total += subtotal;
            }
        }
        
        console.log('New total:', total.toFixed(2));
        
        // Return success with updated total and remaining item count
        res.json({ 
            success: true, 
            message: 'Product removed from cart',
            total: total.toFixed(2),
            itemCount: Object.keys(req.session.productList).length
        });
    } catch (err) {
        console.error('Error in deletefromcart route:', err);
        res.status(500).json({ 
            success: false, 
            message: 'Server error: ' + err.message 
        });
    }
});

module.exports = router;