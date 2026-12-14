import express from 'express';
import * as controller from './controller.js';

const router = express.Router();

router.get('/', controller.getProducts);
router.post('/', controller.getProducts);

router.get('/employee-main', controller.employeeGetProducts);
router.post('/employee-main', controller.employeeGetProducts);

router.get('/product/:id', controller.getProduct);

// database connection example
router.get('/dbtest', controller.getDatabaseTest);

// login and session use examples
router.get('/login', (req, res) => {
	const [error] = req.flash('error');
	const [success] = req.flash('success');
	res.render('login', { 
		title: 'Login', 
		message: error || success || '', 
		messageType: error ? 'error' : success ? 'ok' : ''});
});
router.post('/login', controller.postLogin);

router.get('/logout', (req, res) => {
	const error = req.flash('error');
	const success = req.flash('success');
	res.render('logout', {
		title: 'Logout',
		message: error || success, 
		messageType: error ? 'error' : success ? 'ok' : ''});
});
router.post('/logout', controller.postLogout);

// Employee login page routing
router.get('/employee-login', (req, res) => {
	const [error] = req.flash('error');
	const [success] = req.flash('success');
	res.render('employee-login', { 
		title: 'Employee Login', 
		message: error || success || '', 
		messageType: error ? 'error' : success ? 'ok' : ''});
});
router.post('/employee-login', controller.postEmployeeLogin);

router.get('/registration', (req, res) => {
	const error = req.flash('error');
	const [formData] = req.flash('registerForm');
	res.render('registration', { title: 'Register', message: error, formData: formData ?? {}});
});
router.post('/registration', controller.registerCustomer);

router.get('/change-password', (req, res) => {
	const error = req.flash('error');
	const success = req.flash('success')
	res.render('change-password', { 
		title: 'Change password',
		message: error || success, 
		messageType: error ? 'error' : success ? 'ok' : ''});
});
router.post('/change-password', controller.changePassword);

router.get('/employee-new-password', (req, res) => {
	const error = req.flash('error');
	const success = req.flash('success')
	res.render('employee-new-password', { 
		title: 'Employee new password',
		message: error || success, 
		messageType: error ? 'error' : success ? 'ok' : ''});
});
router.post('/employee-new-password', controller.setEmployeePassword);

router.post('/employee-change-price', controller.employeeChangePrice);
router.post('/employee-change-stock', controller.employeeChangeStock);

router.post('/cart/add', controller.addToCart);
router.post('/cart/modify', controller.modifyCart);
router.post('/cart/delete', controller.deleteFromCart);
router.post('/cart/checkout', controller.checkoutCart);

router.get('/cart', controller.getCart);

router.get('/orders', controller.getOrders);
// url parameter example
router.get('/params/:id', controller.getParameter);

export default router;
