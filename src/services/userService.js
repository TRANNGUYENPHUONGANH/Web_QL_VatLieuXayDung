import { userModel } from '~/models/userModel'
import { StatusCodes } from 'http-status-codes'
import ApiError from '~/utils/ApiError'
import { env } from '~/config/enviroment'
import { jwtProvider } from '~/providers/jwtProvider'
import { CloudinaryProvider } from '~/providers/CloudinaryProvider'
import { BrevoProvider } from '~/providers/BrevoProvider'
import { WEBSITE_DOMAIN } from '~/utils/constants'
import { v4 as uuidv4 } from 'uuid'
import { pickUser } from '~/utils/formatter'
import bcryptjs from 'bcryptjs'
import { USER_ROLE } from '~/utils/constants'
import { DEFAULT_PAGE, DEFAULT_ITEM_PER_PAGE } from '~/utils/constants'

const createNew = async (reqBody) => {
  try {
    const existUser = await userModel.findOneByEmail(reqBody.email)
    if (existUser) throw new ApiError(StatusCodes.CONFLICT, 'Email đã tồn tại!')

    const name = reqBody.email.split('@')[0]

    const newUser = {
      email: reqBody.email,
      password: bcryptjs.hashSync(reqBody.password, 10),
      username: name,
      phone: reqBody.phone,
      displayName: name,
      verifyToken: uuidv4(),
      role: USER_ROLE.CUSTOMER
    }

    const createdUser = await userModel.createNew(newUser)
    const getNewUser = await userModel.findOneById(createdUser.insertedId)

    const verificationLink = `${WEBSITE_DOMAIN}/account/verification?email=${getNewUser.email}&token=${getNewUser.verifyToken}`
    const customSubject = 'builMaterial: Xác thực tài khoản của bạn'

    const userName = createdUser.displayName || 'bạn'

    const htmlContent = `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; border: 1px solid #e0e0e0; border-radius: 8px; overflow: hidden;">

          <div style="background-color: #007bff; padding: 20px; text-align: center;">
            <h1 style="color: #ffffff; margin: 0; font-size: 24px;">builMaterial</h1>
          </div>

          <div style="padding: 30px 20px; background-color: #ffffff;">
            <h2 style="color: #007bff; margin-top: 0;">Xác thực tài khoản</h2>
            <p>Xin chào <strong>${userName}</strong>,</p>
            <p>Cảm ơn bạn đã đăng ký tài khoản tại <strong>builMaterial</strong>. Để bắt đầu sử dụng dịch vụ và mua sắm, vui lòng xác thực địa chỉ email của bạn bằng cách nhấn vào nút bên dưới:</p>

            <div style="text-align: center; margin: 30px 0;">
              <a href="${verificationLink}" target="_blank" style="background-color: #28a745; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 5px; font-weight: bold; font-size: 16px; display: inline-block;">
                Kích hoạt tài khoản ngay
              </a>
            </div>

            <p>Link này sẽ hết hạn sau 24 giờ.</p>
            <p style="margin-top: 30px;">Nếu nút trên không hoạt động, bạn có thể copy và dán đường link sau vào trình duyệt:</p>
            <p style="background-color: #f8f9fa; padding: 10px; border-radius: 4px; word-break: break-all; color: #666; font-size: 13px;">
              ${verificationLink}
            </p>
          </div>

          <div style="background-color: #f4f4f4; padding: 20px; text-align: center; font-size: 12px; color: #888;">
            <p>Nếu bạn không yêu cầu tạo tài khoản này, vui lòng bỏ qua email này.</p>
            <p>&copy; 2024 builMaterial. All rights reserved.</p>
            <p>Địa chỉ: 123 Đường ABC, Quận XYZ, TP.HCM</p>
          </div>
        </div>
      `

    await BrevoProvider.sendEmail(getNewUser.email, customSubject, htmlContent)
    return pickUser(getNewUser)
  } catch (error) { throw error }
}

const verifyAccount = async (reqBody) => {
  try {
    const existUser = await userModel.findOneByEmail(reqBody.email)

    if (!existUser) throw new ApiError(StatusCodes.NOT_FOUND, 'Không tìm thấy tài khoản!')
    if (existUser.isActive) throw new ApiError(StatusCodes.NOT_ACCEPTABLE, 'Tài khoản đã được kích hoạt từ trước!')
    if (reqBody.token !== existUser.verifyToken) throw new ApiError(StatusCodes.NOT_ACCEPTABLE, 'Token xác thực không hợp lệ!')

    const updateData = {
      isActive: true,
      verifyToken: null
    }

    const updatedUser = await userModel.update(existUser._id, updateData)

    return pickUser(updatedUser)
  } catch (error) { throw error }
}

const login = async (reqBody) => {
  try {
    const existUser = await userModel.findOneByEmail(reqBody.email)
    if (!existUser) throw new ApiError(StatusCodes.UNAUTHORIZED, 'Email hoặc mật khẩu không chính xác!')

    if (!existUser.isActive) throw new ApiError(StatusCodes.FORBIDDEN, 'Tài khoản chưa được kích hoạt. Vui lòng kiểm tra email!')

    const isMatch = await bcryptjs.compare(reqBody.password, existUser.password)
    if (!isMatch) throw new ApiError(StatusCodes.UNAUTHORIZED, 'Email hoặc mật khẩu không chính xác!')

    const userInfo = {
      _id: existUser._id,
      email: existUser.email,
      role: existUser.role
    }

    const accessToken = await jwtProvider.generateToken(userInfo, env.ACCESS_TOKEN_SECRET_SIGNATURE, env.ACCESS_TOKEN_LIFE)
    const refreshToken = await jwtProvider.generateToken(userInfo, env.REFRESH_TOKEN_SECRET_SIGNATURE, env.REFRESH_TOKEN_LIFE)

    return {
      accessToken,
      refreshToken,
      ...pickUser(existUser)
    }
  } catch (error) { throw error }
}

const verifyToken = async (clientRefreshToken) => {
  try {
    const refreshTokenDecoded = await jwtProvider.verifyToken(clientRefreshToken, env.REFRESH_TOKEN_SECRET_SIGNATURE)

    const existUser = await userModel.findOneById(refreshTokenDecoded._id)
    if (!existUser) throw new ApiError(StatusCodes.UNAUTHORIZED, 'User không tồn tại!')

    const userInfo = {
      _id: existUser._id,
      email: existUser.email,
      role: existUser.role
    }

    const accessToken = await jwtProvider.generateToken(userInfo, env.ACCESS_TOKEN_SECRET_SIGNATURE, env.ACCESS_TOKEN_LIFE)

    return { accessToken }
  } catch (error) { throw error }
}

const update = async (userId, reqBody, reqFile) => {
  try {
    const existUser = await userModel.findOneById(userId)
    if (!existUser) throw new ApiError(StatusCodes.NOT_FOUND, 'Tài khoản không tồn tại!')

    const updateData = { ...reqBody }

    if (reqBody.current_password && reqBody.new_password) {
      const isMatch = await bcryptjs.compare(reqBody.current_password, existUser.password)
      if (!isMatch) throw new ApiError(StatusCodes.NOT_ACCEPTABLE, 'Mật khẩu hiện tại không chính xác!')

      updateData.password = bcryptjs.hashSync(reqBody.new_password, 10)

      delete updateData.current_password
      delete updateData.new_password
    }

    if (reqFile) {
      const uploadResult = await CloudinaryProvider.streamUpload(reqFile.buffer, 'user-builMaterial')
      updateData.avatar = uploadResult.secure_url
    }

    if (!reqBody.current_password || !reqBody.new_password) {
      delete updateData.password
    }
    delete updateData.email
    delete updateData.role
    delete updateData.isActive

    const updatedUser = await userModel.update(userId, updateData)

    return pickUser(updatedUser)
  } catch (error) { throw error }
}

const getAdminUsers = async ({ page = DEFAULT_PAGE, limit = DEFAULT_ITEM_PER_PAGE, role, isActive }) => {
  try {
    const currentPage = parseInt(page, 10) || DEFAULT_PAGE
    const recordLimit = parseInt(limit, 10) || DEFAULT_ITEM_PER_PAGE
    const skip = (currentPage - 1) * recordLimit

    let matchCondition = {}

    if (role && role !== 'ALL') {
      matchCondition.role = role
    }

    if (isActive !== undefined && isActive !== 'ALL') {
      matchCondition.isActive = isActive === 'true'
    }

    const { users, totalUsers } = await userModel.getUsers(matchCondition, skip, recordLimit)

    return {
      users,
      pagination: {
        totalRecords: totalUsers,
        totalPages: Math.ceil(totalUsers / recordLimit),
        currentPage: currentPage,
        limit: recordLimit
      }
    }
  } catch (error) { throw error }
}

const updateUserStatus = async (userId, updateData) => {
  try {
    const dataToUpdate = {}
    if (updateData.role !== undefined) dataToUpdate.role = updateData.role
    if (updateData.isActive !== undefined) dataToUpdate.isActive = updateData.isActive

    if (Object.keys(dataToUpdate).length === 0) {
      throw new Error('Không có dữ liệu hợp lệ để cập nhật!')
    }

    const updatedUser = await userModel.updateUserStatus(userId, dataToUpdate)

    return updatedUser
  } catch (error) { throw error }
}

export const userService = {
  createNew,
  verifyAccount,
  login,
  verifyToken,
  update,
  getAdminUsers,
  updateUserStatus
}