import { cartModel } from '~/models/cartModel'
import { productModel } from '~/models/productModel'
import ApiError from '~/utils/ApiError'
import { StatusCodes } from 'http-status-codes'

const getCart = async (userId) => {
  const cart = await cartModel.getCartDetail(userId)
  if (!cart) return null

  if (cart.items && cart.items.length > 0) {
    cart.totalPrice = cart.items.reduce((total, item) => {
      return total + (item.price * item.quantity)
    }, 0)
  } else {
    cart.totalPrice = 0
  }

  cart.finalPrice = cart.totalPrice - (cart.discountAmount || 0)
  if (cart.finalPrice < 0) cart.finalPrice = 0

  return cart
}

const addToCart = async ({ userId, productId, quantity }) => {
  const product = await productModel.findOneById(productId)
  if (!product) {
    throw new ApiError(StatusCodes.NOT_FOUND, 'Sản phẩm không tồn tại!')
  }
  let currentStock = product.stockQuantity


  if (quantity > currentStock) {
    throw new ApiError(
      StatusCodes.BAD_REQUEST, 'Số lượng tồn kho không đủ!'
    )
  }

  let cart = await cartModel.findOneByUserId(userId)

  if (!cart) {
    const newCartData = {
      userId: userId.toString(),
      items: [{ productId: productId.toString(), quantity: quantity }],
      totalPrice: 0,
      couponId: null,
      discountAmount: 0,
      finalPrice: 0,
      status: 'active'
    }

    await cartModel.createNew(newCartData)
    return await getCart(userId)
  }

  const existingProductIndex = cart.items.findIndex(item => item.productId.toString() === productId)

  if (existingProductIndex > -1) {
    const newQuantity = cart.items[existingProductIndex].quantity + quantity

    if (newQuantity > currentStock) {
      throw new ApiError(
        StatusCodes.BAD_REQUEST,
        'Số lượng tồn kho không đủ!'
      )
    }

    cart.items[existingProductIndex].quantity = newQuantity

  } else {
    cart.items.push({
      productId: product._id.toString(),
      quantity: quantity
    })
  }

  await cartModel.update(cart._id, {
    items: cart.items,
    updatedAt: Date.now()
  })

  return await getCart(userId)
}

const updateCart = async ({ userId, productId, quantity }) => {
  const cart = await cartModel.findOneByUserId(userId)
  if (!cart) throw new ApiError(StatusCodes.NOT_FOUND, 'Giỏ hàng không tồn tại!')

  const product = await productModel.findOneById(productId)
  if (!product) throw new ApiError(StatusCodes.NOT_FOUND, 'Sản phẩm không tồn tại!')
  const productIndex = cart.items.findIndex(p => p.productId.toString() === productId)

  if (productIndex === -1) {
    throw new ApiError(StatusCodes.BAD_REQUEST, 'Sản phẩm không có trong giỏ hàng!')
  }

  if (quantity === 0) {
    cart.items.splice(productIndex, 1)
  }
  else {
    if (quantity > product.stockQuantity) {
      throw new ApiError(StatusCodes.BAD_REQUEST, 'Số lượng tồn kho không đủ!')
    }
    cart.items[productIndex].quantity = quantity
  }

  // eslint-disable-next-line no-unused-vars
  await cartModel.update(cart._id, {
    items: cart.items,
    couponId: null,
    discountAmount: 0,
    updatedAt: Date.now()
  })

  return await getCart(userId)
}

const deleteItem = async ({ userId, productId }) => {
  const cart = await cartModel.findOneByUserId(userId)
  if (!cart) {
    throw new ApiError(StatusCodes.NOT_FOUND, 'Giỏ hàng không tồn tại!')
  }

  const productExists = cart.items.some(p => p.productId.toString() === productId)
  if (!productExists) {
    throw new ApiError(StatusCodes.BAD_REQUEST, 'Sản phẩm không có trong giỏ hàng để xóa!')
  }

  const newProducts = cart.items.filter(item => item.productId.toString() !== productId)

  await cartModel.update(cart._id, {
    items: newProducts,
    couponId: null,
    discountAmount: 0,
    updatedAt: Date.now()
  })

  return getCart(userId)
}

export const cartService = {
  addToCart,
  getCart,
  updateCart,
  deleteItem
}