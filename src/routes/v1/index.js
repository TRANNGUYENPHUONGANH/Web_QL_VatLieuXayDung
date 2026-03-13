import exprress from 'express'
import { StatusCodes } from 'http-status-codes'
import { productRoute } from './prductroute'
import { categoryRoute } from './categoryRoute'
import { userRoute } from './userRoute'
import { cartRoute } from './cartRoute'
import { couponRoute } from './conpouRoute'
import { orderRoute } from './orderRoute'
import { paymentRoute } from './paymentRoute'
import { dashboardRoute } from './doashbardRoute'
import { reviewRoute } from './reviewRoute'
import { contactRoute } from './contactRoute'
import { articleRoute } from './articleRoute'

const Router = exprress.Router()

Router.get('/status', (req, res) => {
  res.status(StatusCodes.OK).json({ message: 'api sẵn sàng được sử dụng' })
})

Router.use('/products', productRoute)
Router.use('/categories', categoryRoute)
Router.use('/users', userRoute)
Router.use('/cart', cartRoute)
Router.use('/coupons', couponRoute)
Router.use('/orders', orderRoute)
Router.use('/payments', paymentRoute)
Router.use('/dashboard', dashboardRoute)
Router.use('/reviews', reviewRoute)
Router.use('/contacts', contactRoute)
Router.use('/articles', articleRoute)

export const APIS_V1 = Router
