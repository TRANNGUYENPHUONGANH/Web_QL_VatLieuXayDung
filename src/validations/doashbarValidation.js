import { StatusCodes } from 'http-status-codes'
import Joi from 'joi'
import ApiError from '~/utils/ApiError'

const getStatsValidation = async (req, res, next) => {
  const condition = Joi.object({
    days: Joi.number().integer().min(1).max(365).optional()
  })

  try {
    await condition.validateAsync(req.query, { abortEarly: false, stripUnknown: true })
    next()
  } catch (error) {
    next(new ApiError(StatusCodes.UNPROCESSABLE_ENTITY, new Error(error).message))
  }
}

export const dashboardValidation = {
  getStatsValidation
}