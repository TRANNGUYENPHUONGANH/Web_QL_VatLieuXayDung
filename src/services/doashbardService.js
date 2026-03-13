import { orderModel } from '~/models/orderModel'
import { productModel } from '~/models/productModel'
import { userModel } from '~/models/userModel'
import { USER_ROLE } from '~/utils/constants'

const getDashboardStats = async (days = 10) => {
  const targetDate = new Date()
  targetDate.setDate(targetDate.getDate() - days)

  const [
    totalUsers,
    totalOrders,
    lowStockProducts,
    revenueResult,
    orderStatusStats,
    revenueOverTime,
    recentOrders
  ] = await Promise.all([
    userModel.countUsersByRole(USER_ROLE.CUSTOMER),
    orderModel.countTotalOrders(),
    productModel.countLowStock(10),
    orderModel.calculateTotalRevenue(),
    orderModel.getOrderStatusStats(),
    orderModel.getRevenueOverTime(targetDate),
    orderModel.getRecentOrders(5)
  ])

  const formattedOrderStatus = orderStatusStats.map(stat => ({
    name: stat._id,
    value: stat.count
  }))

  const formattedRevenueOverTime = revenueOverTime.map(item => ({
    name: item._id.split('-')[2] + '/' + item._id.split('-')[1],
    revenue: item.dailyRevenue
  }))

  const formattedRecentOrders = recentOrders.map(order => ({
    _id: order._id,
    customerName: order.shippingAddress?.fullname || 'Khách vãng lai',
    phone: order.shippingAddress?.phone || '',
    totalPrice: order.finalPrice,
    status: order.status,
    createdAt: order.createdAt
  }))

  return {
    summary: {
      totalUsers,
      totalOrders,
      lowStockProducts,
      totalRevenue: revenueResult.length > 0 ? revenueResult[0].totalRevenue : 0
    },
    charts: {
      orderStatus: formattedOrderStatus,
      revenueOverTime: formattedRevenueOverTime
    },
    recentOrders: formattedRecentOrders
  }
}

export const dashboardService = {
  getDashboardStats
}
