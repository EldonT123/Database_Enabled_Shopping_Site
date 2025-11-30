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
            
            let result = await pool.request()
                .input('userid', sql.VarChar, req.session.authenticatedUser)
                .query('SELECT * FROM customer WHERE userid = @userid');
            
            if (result.recordset.length === 0) {
                return renderError(res, 'User not found.');
            }
            
            let customer = result.recordset[0];
            
            let html = '<div class="card">';
            html += '<h1 class="form-title">Edit Your Account</h1>';
            
            html += '<form method="POST" action="/editaccount">';
            html += '<div class="form-group">';
            html += '<label for="firstName">First Name:</label>';
            html += '<input type="text" id="firstName" name="firstName" value="' + (customer.firstName || '') + '" required>';
            html += '</div>';
            
            html += '<div class="form-group">';
            html += '<label for="lastName">Last Name:</label>';
            html += '<input type="text" id="lastName" name="lastName" value="' + (customer.lastName || '') + '" required>';
            html += '</div>';
            
            html += '<div class="form-group">';
            html += '<label for="email">Email:</label>';
            html += '<input type="email" id="email" name="email" value="' + (customer.email || '') + '" required>';
            html += '</div>';
            
            html += '<div class="form-group">';
            html += '<label for="phonenum">Phone Number:</label>';
            html += '<input type="tel" id="phonenum" name="phonenum" value="' + (customer.phonenum || '') + '" required>';
            html += '</div>';
            
            html += '<div class="form-group">';
            html += '<label for="address">Address:</label>';
            html += '<input type="text" id="address" name="address" value="' + (customer.address || '') + '" required>';
            html += '</div>';
            
            html += '<div class="form-group">';
            html += '<label for="city">City:</label>';
            html += '<input type="text" id="city" name="city" value="' + (customer.city || '') + '" required>';
            html += '</div>';
            
            html += '<div class="form-group">';
            html += '<label for="state">State/Province:</label>';
            html += '<input type="text" id="state" name="state" value="' + (customer.state || '') + '" required>';
            html += '</div>';
            
            html += '<div class="form-group">';
            html += '<label for="postalCode">Postal Code:</label>';
            html += '<input type="text" id="postalCode" name="postalCode" value="' + (customer.postalCode || '') + '" required>';
            html += '</div>';
            
            html += '<div class="form-group">';
            html += '<label for="country">Country:</label>';
            html += '<input type="text" id="country" name="country" value="' + (customer.country || '') + '" required>';
            html += '</div>';
            
            html += '<div class="form-group">';
            html += '<label for="newPassword">New Password (leave blank to keep current):</label>';
            html += '<input type="password" id="newPassword" name="newPassword">';
            html += '</div>';
            
            html += '<div class="form-group">';
            html += '<label for="confirmPassword">Confirm New Password:</label>';
            html += '<input type="password" id="confirmPassword" name="confirmPassword">';
            html += '</div>';
            
            html += '<button type="submit" class="btn btn-primary">Save Changes</button>';
            html += '<a href="/" class="btn btn-reset">Cancel</a>';
            html += '</form>';
            
            html += '</div>';
            
            res.render('editaccount', {
                title: 'Edit Account',
                content: html
            });
        } catch(err) {
            console.error('Error loading account:', err);
            renderError(res, 'Error loading account information.');
        }
    })();
});

router.post('/', function(req, res, next) {
    if (!auth.checkAuthentication(req, res)) {
        return;
    }
    
    let firstName = req.body.firstName;
    let lastName = req.body.lastName;
    let email = req.body.email;
    let phonenum = req.body.phonenum;
    let address = req.body.address;
    let city = req.body.city;
    let state = req.body.state;
    let postalCode = req.body.postalCode;
    let country = req.body.country;
    let newPassword = req.body.newPassword;
    let confirmPassword = req.body.confirmPassword;
    
    // Validation
    if (!firstName || !lastName || !email || !phonenum || !address || !city || !state || !postalCode || !country) {
        return renderError(res, 'All fields are required.');
    }
    
    if (newPassword && newPassword !== confirmPassword) {
        return renderError(res, 'Passwords do not match.');
    }
    
    if (newPassword && newPassword.length < 6) {
        return renderError(res, 'Password must be at least 6 characters long.');
    }
    
    let emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        return renderError(res, 'Please enter a valid email address.');
    }
    
    (async function() {
        try {
            let pool = await sql.connect(dbConfig);
            
            // Check if email is already used by another user
            let emailCheck = await pool.request()
                .input('email', sql.VarChar, email)
                .input('userid', sql.VarChar, req.session.authenticatedUser)
                .query('SELECT email FROM customer WHERE email = @email AND userid != @userid');
            
            if (emailCheck.recordset.length > 0) {
                return renderError(res, 'Email is already in use by another account.');
            }
            
            // Build update query
            let updateQuery = `UPDATE customer SET 
                                firstName = @firstName,
                                lastName = @lastName,
                                email = @email,
                                phonenum = @phonenum,
                                address = @address,
                                city = @city,
                                state = @state,
                                postalCode = @postalCode,
                                country = @country`;
            
            let request = pool.request()
                .input('firstName', sql.VarChar, firstName)
                .input('lastName', sql.VarChar, lastName)
                .input('email', sql.VarChar, email)
                .input('phonenum', sql.VarChar, phonenum)
                .input('address', sql.VarChar, address)
                .input('city', sql.VarChar, city)
                .input('state', sql.VarChar, state)
                .input('postalCode', sql.VarChar, postalCode)
                .input('country', sql.VarChar, country)
                .input('userid', sql.VarChar, req.session.authenticatedUser);
            
            if (newPassword) {
                updateQuery += `, password = @password`;
                request.input('password', sql.VarChar, newPassword);
            }
            
            updateQuery += ` WHERE userid = @userid`;
            
            await request.query(updateQuery);
            
            let html = '<div class="card">';
            html += '<h1 class="form-title">Account Updated Successfully!</h1>';
            html += '<p>Your account information has been updated.</p>';
            html += '<a href="/" class="btn btn-primary">Return Home</a>';
            html += '</div>';
            
            res.render('editaccount', {
                title: 'Account Updated',
                content: html
            });
        } catch(err) {
            console.error('Error updating account:', err);
            renderError(res, 'An error occurred while updating your account.');
        }
    })();
});

function renderError(res, message) {
    let html = '<div class="card">';
    html += '<h1 class="form-title">Error</h1>';
    html += '<div class="alert alert-error">';
    html += '<p>' + message + '</p>';
    html += '</div>';
    html += '<a href="/editaccount" class="btn btn-primary">Go Back</a>';
    html += '</div>';
    
    res.render('editaccount', {
        title: 'Error',
        content: html
    });
}

module.exports = router;