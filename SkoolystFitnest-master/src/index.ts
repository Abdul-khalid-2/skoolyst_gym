import express, {Request, Response} from "express";
import cookieParser from 'cookie-parser'
import {ApolloServer, Config, ExpressContext} from 'apollo-server-express';
import schema from './shared/directives/loadSchema';
import connection from "./database/connection";
import {basePath, disableAuthAccess, disableGraphqlIntrospection, getFakeAuth, NODE_ENV, UPLOAD_DIR} from './shared/config'
import { config }  from "dotenv"
import Context from "./schema/context";
import handleAuth from "./handleAuth";
import bodyParser from 'body-parser';
import {adminLogin, refreshToken, adminLogout, userPermissions, uploadImageHandler, handleFileUploadError, deleteFile, dashboardStats} from "./endpoints/admin";
import { billingTotal } from "./endpoints/payment";
import { biometricAttendance, updateCustomerBiometric } from "./endpoints/biometric";
import cors from 'cors'
import {JobHandler} from "./scheduler/handler";
import https from 'https'
import fs from 'fs'
import path from 'path'
import {Auth} from './middleware/auth'
import {FileUploader} from './middleware/fileUploader'
import {isGymPrefixUnique} from "./endpoints/gym";
import {createOtp, invite, resetPassword, validateInvite, verifyOtp} from "./endpoints/reset.password";
import {stripeCallback} from "./endpoints/webhook";
import {syncPermissions} from "./endpoints/sync-permissions";

// Suppress specific deprecation warning from Bull queue library
process.removeAllListeners('warning');
process.on('warning', (warning) => {
    if (warning.name === 'DeprecationWarning' && warning.message.includes('Calling promisify on a function that returns a Promise')) {
        return; // Ignore this specific warning
    }
    console.warn(warning.name, warning.message);
});

/**
 * Setup application config and environment variables.
 * */
config()
const app = express()
app.use(express.json());
app.use(cookieParser());
app.use(bodyParser.json());

/**
* Configure cors. Whitelist origins for storing http only cookie on client-side.
* */
const allowedOrigins = ['https://app.skoolystfitnest.com','https://dev.skoolystfitnest.com','https://studio.apollographql.com','https://localhost','https://localhost:3000','http://localhost:3000','http://localhost:3001','http://localhost:3002','http://localhost:3003','http://localhost:5173'];
const corsOptions = {
    origin: allowedOrigins,
    optionsSuccessStatus: 200,
    credentials: true
};
app.use(cors(corsOptions));
const port = process.env.NODE_PORT || 5001;
const prefix = 'api';

/**
* Setup context with auth
* */
let authContext:any
const setupAuthContext = async (connection: any, schema: any, req: any) => {
    let auth
    if (disableAuthAccess) {
        auth = getFakeAuth()
    }else{
        const { user }: any = await handleAuth({ req });
        auth = user
    }
    if(!authContext){
        authContext =  Context.getInstance(connection, schema, req, auth);
    }
    return authContext
};

/**
 * Setup context without auth
 * */
export const setupWithoutAuthContext = (connection: any, schema: any) => {
    return new Context(connection, schema);
};

declare module 'express' {
    export interface Request {
        user?: any;
        file_uploaded?: any;
    }
}

(async () => {
    await connection.initialize();
    const ctx:Context = setupWithoutAuthContext(connection,schema)

    try{
        /**
         * Application routes
         * */
        app.get(`/${prefix}/health`, async (req:Request,res:Response) => {
            await ctx.membership.initiateGsReminder()
            res.json({ message: 'Kudos!' })
        })
        app.get(`/${prefix}/sync-permissions`, syncPermissions)
        app.post(`/${prefix}/login`, adminLogin)
        app.post(`/${prefix}/refresh-token`, refreshToken)
        app.post(`/${prefix}/logout`, adminLogout)
        app.get(`/${prefix}/user-permissions`, Auth, userPermissions)
        // @ts-ignore
        app.post(`/${prefix}/upload-image`, Auth, FileUploader.single('file'), uploadImageHandler, handleFileUploadError);
        app.post(`/${prefix}/delete-file`, Auth, deleteFile);
        app.post(`/${prefix}/billing-total`, Auth, billingTotal);
        app.get(`/${prefix}/is-gym-prefix-unique`, Auth, isGymPrefixUnique)
        app.post(`/${prefix}/fix-class`, async (req:Request,res:Response) => {
            const params = {
                scheduleGroupId: req.body.scheduleGroupId,
                bookedFor: req.body.bookedFor,
                bookedTill: req.body.bookedTill,
            }
            res.json({ data: await ctx.buyAGymClass.getScheduledClassDates(params) });
        })
        app.post(`/${prefix}/create-otp`, createOtp)
        app.post(`/${prefix}/verify-otp`, verifyOtp)
        app.post(`/${prefix}/reset-password`, resetPassword)
        app.post(`/${prefix}/invite`, invite)
        app.get(`/${prefix}/validate-invite`, validateInvite)
        app.get(`/${prefix}/dashboard-stats`, Auth, dashboardStats)
        app.post(`/${prefix}/webhook/callback`, stripeCallback)
        app.post(`/${prefix}/biometric-attendance`, biometricAttendance)
        app.post(`/${prefix}/biometric-update-customer`, Auth, updateCustomerBiometric)

        /**
         * Make uploads folder publicly accessible
         * */
        app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

        /**
         * Provide schema and resolvers to apollo server instance.
         * */
        const server = new ApolloServer({
            schema,
            introspection: !disableGraphqlIntrospection,
            async context({ req }) {
                if(authContext){
                    const { user }: any = await handleAuth({ req });
                    authContext.setReq(req)
                    authContext.setAuth(user)
                }
                const ctx = authContext || await setupAuthContext(connection, schema, req);
                ctx.req = req;
                return ctx;
            },
        } as Config<ExpressContext>)

        const cronHandler = new JobHandler(ctx)
        await cronHandler.startWorkers()

        /**
        * Kickoff apollo and express server.
        * */
        await server.start();
        server.applyMiddleware({ app, path: '/graphql', cors: { origin: allowedOrigins, credentials: true } });
        if(process.env.NODE_HOST?.indexOf('https') !== -1 && process.env.NODE_ENV === NODE_ENV.local){
            const sslOptions = {
                key: fs.readFileSync(process.env.SSL_PRIVATE_KEY || '' ),
                cert: fs.readFileSync(process.env.SSL_CERTIFICATE || '' ),
            }
            https.createServer(sslOptions, app).listen(port , () => console.log(`Https server ready at ${basePath}`))
        }else{
            app.listen(port , () => console.log(`Server ready at ${basePath}`))
        }

        /**
        * Make upload directories.
        * */
        for (const key of Object.keys(UPLOAD_DIR)) {
            const dirPath = path.resolve(__dirname,'../uploads/'+UPLOAD_DIR[key])
            if (!fs.existsSync(dirPath)) {
                fs.mkdirSync(dirPath, { recursive: true });
            }
        }

        /**
        * Create temp directory
        * */
        const tempPath = path.resolve(__dirname,'../temp')
        if (!fs.existsSync(tempPath)) {
            fs.mkdirSync(tempPath, { recursive: false });
        }
    }catch (e) {
        console.log(e)
    }
})()