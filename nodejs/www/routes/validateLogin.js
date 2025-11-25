const express = require('express');
const router = express.Router();
const auth = require('../auth');
const sql = require('mssql');

router.post('/', function(req, res) {
    // Have to preserve async context since we make an async call
    // to the database in the validateLogin function.
    (async () => {
        let authenticatedUser = await validateLogin(req);
        if (authenticatedUser) {
            res.redirect("/");
        } else {
            res.redirect("/login");
        }
     })();
});

async function validateLogin(req) {
    if (!req.body || !req.body.username || !req.body.password) {
        return false;
    }

    let username = req.body.username;
    let password = req.body.password;
    let authenticatedUser =  await (async function() {
        try {
            let pool = await sql.connect(dbConfig);

            let sqlQuery = "SELECT customerId, firstName, lastName, userid FROM customer WHERE userid = @username AND password = @password";

            let result = await pool.request()
                .input('username', sql.VarChar, username)
                .input('password', sql.VarChar, password)
                .query(sqlQuery);

            if (result.recordset.length > 0) {
                let customer = result.recordset[0];
                req.session.authenticatedUser = customer.userid;
                req.session.customerId = customer.customerId;
                req.session.firstName = customer.firstName;
                req.session.lastName = customer.lastName;
                return customer.userid;
            }

            return false;
        } catch(err) {
            console.dir(err);
            return false;
        }
    })();

    return authenticatedUser;
}

module.exports = router;
