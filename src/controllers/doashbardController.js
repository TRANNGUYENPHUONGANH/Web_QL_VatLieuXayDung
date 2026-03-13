import { StatusCodes } from 'http-status-codes'
import { dashboardService } from '~/services/doashbardService'

const getStats = async (req, res, next) => {
  try {
    const days = req.query.days ? parseInt(req.query.days) : 7

    const dashboardData = await dashboardService.getDashboardStats(days)

    res.status(StatusCodes.OK).json({
      success: true,
      message: 'Lấy doashbar thành công',
      data: dashboardData
    })
  } catch (error) {
    next(error)
  }
}

export const dashboardController = {
  getStats
}