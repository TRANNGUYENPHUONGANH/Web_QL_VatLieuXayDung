import Joi from 'joi'
import { StatusCodes } from 'http-status-codes'
import ApiError from '~/utils/ApiError'
import { OBJECT_ID_RULE, OBJECT_ID_RULE_MESSAGE } from '~/utils/validator'
import { UNIT_PRODUCT } from '~/utils/constants'

const createNew = async (req, res, next) => {
  const correctCondition = Joi.object({
    categoryId: Joi.string().required().pattern(OBJECT_ID_RULE).message(OBJECT_ID_RULE_MESSAGE),
    name: Joi.string().required().min(3).max(100).trim().strict().messages({
      'any.required': 'Tên là bắt buộc',
      'string.empty': 'Tên không được để trống',
      'string.min': 'Tên phải có từ 3 kí tự trở lên',
      'string.max': 'Tên phải ít hơn 100 ký tự',
      'string.trim': 'Tên không được để khoảng trắng ở đầu và cuối'
    }),
    sku: Joi.string().trim().optional().allow(null, ''),
    unit: Joi.string().valid(...Object.values(UNIT_PRODUCT)).required(),
    referencePrice: Joi.number().min(0).required(),
    stockQuantity: Joi.number().min(0).required(),
    description: Joi.string().trim().optional().allow(null, ''),
    image: Joi.string().trim().optional().allow(null, '')
  })

  try {
    await correctCondition.validateAsync(req.body, {
      abortEarly: false,
      stripUnknown: true
    })
    next()
  } catch (error) {
    next(new ApiError(StatusCodes.UNPROCESSABLE_ENTITY, error.message))
  }
}

const update = async (req, res, next) => {
  // không cần required khi update
  const correctCondition = Joi.object({
    categoryId: Joi.string().pattern(OBJECT_ID_RULE).message(OBJECT_ID_RULE_MESSAGE),
    name: Joi.string().min(3).max(100).trim().strict().messages({
      'string.empty': 'Tên không được để trống',
      'string.min': 'Tên phải có từ 3 kí tự trở lên',
      'string.max': 'Tên phải ít hơn 100 ký tự',
      'string.trim': 'Tên không được để khoảng trắng ở đầu và cuối'
    }),
    sku: Joi.string().trim().optional().allow(null, ''),
    unit: Joi.string().valid(...Object.values(UNIT_PRODUCT)),
    referencePrice: Joi.number().min(0),
    stockQuantity: Joi.number().min(0),
    description: Joi.string().trim().optional().allow(null, ''),
    image: Joi.string().trim().optional().allow(null, '')
  })

  try {
    await correctCondition.validateAsync(req.body, { abortEarly: false, allowUnknown: true })
    next()
  } catch (error) { next(new ApiError(StatusCodes.UNPROCESSABLE_ENTITY, error.message)) }
}

const checkProductId = async (req, res, next) => {
  const condition = Joi.object({
    id: Joi.string().required().pattern(OBJECT_ID_RULE).message(OBJECT_ID_RULE_MESSAGE)
  })

  try {
    await condition.validateAsync(req.params)
    next()
  } catch (error) {
    next(new ApiError(StatusCodes.BAD_REQUEST, error.message))
  }
}

export const productValidation = {
  createNew,
  update,
  checkProductId
}
