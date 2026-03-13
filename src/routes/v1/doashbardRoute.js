import express from 'express'
import { authMiddleware } from '~/middlewares/authMiddleware'
import { dashboardController } from '~/controllers/doashbardController'
import { dashboardValidation } from '~/validations/doashbarValidation'

const Route = express.Router()
Route.route('/').get(
  authMiddleware.isAuthorized,
  authMiddleware.isAuthorizedAdmin,
  dashboardValidation.getStatsValidation,
  dashboardController.getStats
)

export const dashboardRoute = Route
