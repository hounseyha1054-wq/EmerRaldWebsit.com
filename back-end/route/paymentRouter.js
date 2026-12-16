import express from 'express';
import { createPayment, paymentCallback, paymentStatus, createPaymentQr, startQrOrder, confirmQrOrder } from '../controller/paymentController.js';

const paymentRouter = express.Router();

paymentRouter.post('/create', createPayment);
paymentRouter.post('/create-qr', createPaymentQr);
paymentRouter.post('/qr-order/start', startQrOrder);
paymentRouter.post('/qr-order/confirm', confirmQrOrder);
paymentRouter.post('/callback', paymentCallback);
paymentRouter.get('/status/:transactionId', paymentStatus);

export default paymentRouter;
