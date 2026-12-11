import express from 'express';
import * as controller from './controller.js';

const router = express.Router();

router.get('/', controller.getProducts);

// database connection example
router.get('/dbtest', controller.getDatabaseTest);

// login and session use examples
router.get('/login', (req, res) => {
	const [message] = req.flash('error')
	res.render('login', { title: 'Login', message});
});
router.post('/login', controller.postLogin);
router.get('/logout', (req, res) => {
	res.render('logout', { title: 'Logout' });
});
router.post('/logout', controller.postLogout);

router.get('/registration', (req, res) => {
	res.render('registration', { title: 'Register' });
});

// url parameter example
router.get('/params/:id', controller.getParameter);

export default router;
