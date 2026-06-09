import {NextFunction, Request, Response} from 'express'
import connection from "../ormconfig";
import { Admin as AdminEntity } from "../database/entity/Admin";
import { compare } from "bcrypt";
import { sign, verify, decode } from "jsonwebtoken";
import {jwtConfig, TEMP_DIR_PATH} from "../shared/config";
import { first,lowerCase } from "lodash";
import ShortUniqueId from "short-unique-id";
import RedisClient from "../database/redis";
import {AuthenticationError} from "apollo-server-express";
import {MulterError} from "multer";
import {_deleteFile} from "../shared/lib/util";
import {Brand} from "../database/entity/Brand";
import {Gym} from "../database/entity/Gym";
import {accessRulesByRoleHierarchy} from "../shared/directives/DataRoleUtils";
import {AdminError} from "../schema/admin/enum";
import moment from "moment";
import Context from "../schema/context";
import schema from "../shared/directives/loadSchema";
import {DashboardStatsInput} from "../schema/admin/interfaces";
import {Roles, Status} from "../database/entity/root/enums";
import {SubscriptionStatus} from "../schema/subscription/enum";
import {Country} from "../database/entity/Country";

export const adminLogin = async (req:Request, res:Response) => {
    try{
        const { email, password } = req.body;
        if(!email || !password ) {
            return res.send({ status: false, message: 'Credentials required.' })
        }

        /**
         * Fetch admins along with its associations.
         * */
        const admin:AdminEntity | null = await connection.getRepository(AdminEntity).findOne({
            relations: ['roles', 'brands', 'brands.subscription', 'gyms', 'gyms.brand', 'gyms.brand.subscription'],
            where: { email }
        })
        if(!admin){
            return res.send({ status: false, message: 'User does not exist.' })
        }
        if(admin.status !== Status.ACTIVE){
            return res.send({ status: false, message: 'Account deactivated.' })
        }

        /**
        * Get subscription for roles below super-admin
        * Prevent login for roles below brand-admin
        * */
        let subscription:any = null, currency, countryId
        const role:any = first(admin.roles)!
        if(role.name !== Roles.SUPER_ADMIN){
            const brand:any = admin.brands.length ? first(admin.brands) : first(admin.gyms)!.brand
            const country = await connection.getRepository(Country).findOneBy({id: brand.countryId})
            currency = {code: country!.currency!.code, symbol: country!.currency!.symbol}
            countryId = country!.id
            subscription = brand.subscription
            if(role.name !== Roles.BRAND_ADMIN){
                if(subscription.status === SubscriptionStatus.EXPIRED){
                    return res.send({ status: false, message: 'Subscription expired. Time to renew!' })
                }
            }
        }

        /**
         * Match password with hashed password
         * */
        const match = await compare(password, admin.password);
        if(!match){
            return res.send({ status: false, message: 'Incorrect email or password.' })
        }

        /**
         * Prepare payload and sign jwt for 10hrs lifetime.
         * */
        const key = (new ShortUniqueId({ length: 8 })).rnd()
        const payload = {
            id:admin.id,
            firstName: admin.firstName,
            lastName: admin.lastName,
            role: { id: role.id, name: role.name },
            roles:[lowerCase(first(admin.roles)!.name)],
            isAdmin:admin.isAdmin,
            brands: admin.brands.length ? admin.brands.map((e:Brand) => e.id) : admin.gyms.map((e:Gym) => e.brand.id),
            gyms: admin.gyms.map((e) => e.id),
            subscriptionStatus: subscription?.status || null,
            currency, key, countryId
        }
        const token = sign({id: admin.id, key}, jwtConfig.jwtSecretKey ,{ expiresIn: jwtConfig.accessTokenTTL })
        const refreshToken = sign({id: admin.id, key}, jwtConfig.jwtSecretKey ,{ expiresIn: jwtConfig.refreshTokenTTL })
        res.cookie('refreshToken', refreshToken, { httpOnly: true, secure: true, maxAge: jwtConfig.refreshTokenCookieExpiry });
        res.send({ token, status: true, message: 'Logged in successfully!', admin: payload })
    }catch (e) {
        console.log(e)
    }
}

export const refreshToken = async (req:Request, res:Response) => {
    const authorization = req.header('Authorization');
    let user:any
    if(authorization){
        try{
            const token = authorization.replace('Bearer ', '')
            user = decode(token)
            if(user.key){
                const value = await RedisClient.get('token:'+user.key)
                if(value === token){
                    throw new AuthenticationError('Token blacklisted.');
                }
            }
        }catch (e:any) {
            return res.status(401).send({ status: false, message: e.message });
        }
    }else{
        return res.status(401).send({ status: false, message: 'Token is required' });
    }

    user = await connection.getRepository(AdminEntity).findOne({
        where: { id:user.id }
    })

    if(user.status !== Status.ACTIVE) {
        return res.status(401).send({ status: false, message: 'Account deactivated.' });
    }

    try {
        const decoded:any = verify(req.cookies.refreshToken, jwtConfig.jwtSecretKey);
        delete decoded.iat
        delete decoded.exp
        const token = sign(decoded, jwtConfig.jwtSecretKey ,{ expiresIn: jwtConfig.accessTokenTTL })
        return res.send({ token, status: true, message: 'Token refreshed successfully!' })
    } catch (error) {
        console.log(error)
        return res.status(401).send({ status: false, message: 'Invalid token' });
    }
}

export const adminLogout = async (req:Request, res:Response) => {
    try {
        const authorization:any = req.header('Authorization');
        if(authorization){
            const token = authorization.replace('Bearer ', '')
            const decoded:any = decode(token)
            if(decoded.id){
                await RedisClient.set('token:'+decoded.key,token,{ex: jwtConfig.refreshTokenTTL})
            }
        }
        res.clearCookie("refreshToken");
        res.send({ status: true, message: 'Logged out successfully!' })
    } catch (error) {
        console.log(error)
        return res.status(401).send({ status: false, message: 'Invalid token' });
    }
}

export const userPermissions = async (req:Request, res:Response) => {
    const role:any = first(req.user.roles)
    if(role.name === Roles.SUPER_ADMIN){
        res.send({ status: true, message: 'Data fetched successfully!', data: ['*'] })
        return
    }

    const brand:any = await connection.getRepository(Brand).findOne({
        relations: ['subscription','subscription.subscriptionPaymentPlan'],
        where: {
            id: first(req.user.brands) as string
        }
    })
    if(!brand?.subscription || brand.subscription.status === SubscriptionStatus.EXPIRED){
        res.send({ status: true, message: 'Data fetched successfully!', data: [] })
        return
    }

    const ctx = Context.getInstance(connection,schema,req,req.user)
    const permissions = await ctx.admin.userPermissions(role,brand)

    res.send({ status: true, message: 'Data fetched successfully!', data: permissions })
}

export const uploadImageHandler = async (req:any, res:Response) => {
    res.send({
        status: true,
        file_uploaded: req.file_uploaded || null,
        message: "Uploaded Successfully!",
    });
}

export const handleFileUploadError = (err: any, req: Request, res: Response, next: NextFunction) => {
    if (err instanceof MulterError) {
        let message = err.message || "Multer error occurred."
        if(err.code === 'LIMIT_FILE_SIZE'){
            message = 'File size must not exceed 1MB'
        }else if(err.code === 'LIMIT_UNEXPECTED_FILE') {
            message = 'Only .png, .jpg allowed.'
        }
        return res.status(200).json({
            status: false,
            message,
        });
    } else if (err) {
        return res.status(200).json({
            status: false,
            message: err.message || "An error occurred during file upload.",
        });
    }
    next();
};

export const deleteFile = async (req:Request, res:Response) => {
    if(!req.body.filename){
        return res.status(200).json({
            status: false,
            message: 'Filename is required.',
        });
    }
    const response = await _deleteFile(TEMP_DIR_PATH+'/'+req.body.filename)
    return res.status(200).json(response)
}

export const dashboardStats = async (req:Request, res:Response) => {
    const gymId:string = req.query?.gymId as string || ''
    if(!gymId){
        return {status: false, error: AdminError.NOT_ALLOWED, errorMessage: 'Permission denied' }
    }

    const ctx = Context.getInstance(connection,schema,req,req.user)
    if (!(await accessRulesByRoleHierarchy(ctx, { gymId }))) {
        return {status: false, error: AdminError.NOT_ALLOWED, errorMessage: 'Permission denied' }
    }

    const gym:Gym = await ctx.gym.repository.findOne( { relations: ['brand','brand.country'] , where: {id:gymId} })
    const timezones:any[] = JSON.parse(gym.brand.country.timezones as string)
    const gmtOffset = first(timezones).gmtOffset/3600

    const start = moment(req.query?.start as string || undefined).toDate()
    const end = moment(req.query?.end as string || undefined).toDate()
    const input:DashboardStatsInput = { start, end, gymId }

    const [totalExpense,activeMemberships,totalRevenue,totalPTCommission] = await Promise.all([
        ctx.expense.totalExpense({...input,gmtOffset}),
        ctx.membershipUtils.getGymActiveMembershipsCount(input),
        ctx.payment.totalRevenue(input),
        ctx.commission.totalPTCommission(input)
    ])

    return res.status(200).json({ status: true, data: { activeMemberships, totalRevenue, totalExpense, totalPTCommission } })
}