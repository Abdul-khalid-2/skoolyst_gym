import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import moment from 'moment';
import { ExpenseType } from '../../database/entity/root/enums';
import {OrderType} from "../../schema/root/enum";
import { Like } from 'typeorm';
import { mapKeys, keys, snakeCase, isArray, map, camelCase } from 'lodash';
import assert from "assert";
import querystring from "querystring";
import {APP_LOGO, basePath, TEMP_DIR_PATH, UPLOAD_DIR, UPLOAD_DIR_PATH, STORAGE} from "../config";
import {MembershipStatus} from "../../schema/membership/enum";
import {unlink,rename,readFileSync} from "fs";
import path from "path";
import {S3Client, PutObjectCommand, DeleteObjectCommand} from "@aws-sdk/client-s3";
import connection from "../../ormconfig";
import Context from "../../schema/context";
import schema from "../directives/loadSchema";
import {SentMessageInfo} from "nodemailer";
import {SendEmailInput} from "../../interfaces";
import {renderFile} from 'ejs';
import {Admin} from "../../database/entity/Admin";
import {AdminType} from "../../schema/admin/enum";
import {BrandAdmin} from "../../database/entity/BrandAdmin";
import {GymAdmin} from "../../database/entity/GymAdmin";
import {Gym} from "../../database/entity/Gym";

const saltSound = 15;

export const cryptoRandomString = (length: any) => {
    if (!Number.isFinite(length)) {
        throw new TypeError('Expected a finite number');
    }

    return crypto
        .randomBytes(Math.ceil(length / 2))
        .toString('hex')
        .slice(0, length);
};

export const createPasswordFromString = (string: string) => {
    return bcrypt.hashSync(string, saltSound);
};

export const getIntersectingDates = (list: any) => {
    if (list?.length <= 1) return null;

    let intersectingDateMsgs = [];

    const format = 'hh:mm:ss';
    let cList = [...list];

    while (cList.length > 1) {
        let targetItem = cList[0];
        for (let i = 1; i < cList.length; i++) {
            let compareItem = cList[i];

            if (isOverlapping(format, targetItem.start, targetItem.end, compareItem.start, compareItem.end)) {
                intersectingDateMsgs.push(
                    `${targetItem.start}-${targetItem.end} and ${compareItem.start}-${compareItem.end} intersecting dates detected!`
                );
            }
        }
        cList.splice(0, 1);
    }

    return intersectingDateMsgs;
};

function isOverlapping(format: string, start1: string, end1: string, start2: string, end2: string) {
    return moment(start1, format).isBefore(moment(end2, format)) && moment(start2, format).isBefore(moment(end1, format));
}

export const hasMissingTimesInArray = (format: string, dayOpening: any, list: any) => {
    if (list?.length <= 0) return null;
    let cList = [...list];

    const shouldBe = moment.duration(moment(dayOpening.end, format).diff(moment(dayOpening.start, format))).asMinutes();

    let totalMinutesInList = 0;
    cList.forEach(function (item) {
        totalMinutesInList += moment.duration(moment(item.end, format).diff(moment(item.start, format))).asMinutes();
    });

    return shouldBe !== totalMinutesInList;
};

const formatInt = (int: number): string => {
    if (int < 10) {
        return `0${int}`;
    }
    return `${int}`;
};

export const formatDuration = (duration: any): string => {
    const seconds = duration.seconds();
    const minutes = duration.minutes();
    const hours = duration.hours();
    if (hours > 0) {
        return `${formatInt(hours)}:${formatInt(minutes)}:${formatInt(seconds)}`;
    }
    if (minutes > 0) {
        return `${formatInt(minutes)}:${formatInt(seconds)}`;
    }
    return `00:${formatInt(seconds)}`;
};

export const hashObject = (object: any) => {
    const hash = crypto
        .createHash('md5')
        .update(
            JSON.stringify(object, function (k, v) {
                if (k[0] === '_') return undefined;
                // remove api stuff
                else if (typeof v === 'function')
                    // consider functions
                    return v.toString();
                return v;
            })
        )
        .digest('hex');
    return hash;
};

export const generateInvoiceNo = async (gymId:any,orderType:OrderType):Promise<string> => {
    const ctx = Context.getInstance(connection,schema)
    let invoiceNo:string
    const expenseTypeObj:any = ExpenseType
    const expenseType = expenseTypeObj?.[orderType] || null
    if(!expenseType) {
        throw new Error('Expense type not defined.')
    }

    const gym:Gym = await ctx.gym.repository.findOneBy({id: gymId})
    let subCode = gym.prefix + expenseType
    subCode+= moment().format('-MMYY-')

    const order = await ctx.payment.repository
        .createQueryBuilder("payment")
        .where("payment.gymId = :gymId", { gymId })
        .andWhere("payment.invoiceNo LIKE :prefix", { prefix: `${subCode}%` })
        .orderBy(`CAST(SUBSTRING(payment.invoiceNo, LENGTH(:subCode) + 1) AS INTEGER)`, "DESC")
        .setParameter("subCode", subCode)
        .getOne()

    if(order){
        const num:number = parseInt(order.invoiceNo.replace(subCode,'')) + 1
        invoiceNo = subCode + num
    }else{
        invoiceNo = subCode + '1'
    }
    return invoiceNo
}

export const cloneObject = (object: any): any => JSON.parse(JSON.stringify(object));

export const isValidPassword = (password:string): boolean => {
    const regex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).+$/;
    return regex.test(password);
}

export const transformToSnakeCase = (data: any) => {
    const snakeCaseObj = (obj: any) => {
        const dataWithSnakeCase = mapKeys(obj, (value: any, key: any) => snakeCase(key));
        keys(obj).forEach((key: string | number) => {
            delete obj[key];
        });

        keys(dataWithSnakeCase).forEach((key: string | number) => {
            obj[key] = dataWithSnakeCase[key];
        });

        return obj;
    };
    return isArray(data) ? map(data, snakeCaseObj) : snakeCaseObj(data);
};

export const transformToCamelCase = (data: {}[]): any[] => {
    assert(isArray(data), 'Must be an array of objects');
    data.forEach((obj: any): void => {
        const objWithCamelCase = mapKeys(obj, (value: any, key: string): {} => camelCase(key));

        Object.keys(obj).forEach((key: string): void => {
            delete obj[key];
        });

        Object.keys(objWithCamelCase).forEach((key: string): void => {
            obj[key] = objWithCamelCase[key];
        });
    });
    return data;
};

export const buildAbsoluteUrl = (relativePath = '/', params = {}): string => {
    const _relativePath = relativePath.charAt(0) === '/' ? relativePath : `/${relativePath}`;
    let absoluteUrl = `${basePath}${_relativePath}`;
    if (Object.keys(params).length > 0) {
        absoluteUrl += `?${querystring.stringify(params)}`;
    }
    return absoluteUrl;
};

export const membershipActiveStatuses = ():MembershipStatus[] => {
    return [MembershipStatus.ACTIVE, MembershipStatus.UPCOMING]
}

export const cryptoKnownString = (str: any) => {
    return crypto.createHash('md5').update(str).digest('hex');
}

export const isMembershipWithinDateRange = (inputStartDate:string, inputEndDate:string, { startDate, endDate }:any) => {
    return inputStartDate >= startDate && ( !endDate || inputEndDate <= endDate);
}

export const _deleteFile = async (filepath:string):Promise<{status:boolean, message:string}> => {
    if(process.env.STORAGE === STORAGE.S3) {
        try {
            // Extract bucket name and S3 key from filepath
            let s3Bucket = process.env.AWS_S3_BUCKET || '';
            let s3Key = '';
            
            // Extract bucket name from URL if full URL is provided
            if (s3Bucket.startsWith('http://') || s3Bucket.startsWith('https://')) {
                const urlMatch = s3Bucket.match(/https?:\/\/([^\.]+)\.s3\./);
                if (urlMatch && urlMatch[1]) {
                    s3Bucket = urlMatch[1];
                } else {
                    return { status: false, message: 'Invalid S3 bucket URL format' };
                }
            }
            
            if (!s3Bucket) {
                return { status: false, message: 'AWS_S3_BUCKET environment variable is required' };
            }
            
            if (filepath.startsWith('http://') || filepath.startsWith('https://')) {
                // Full URL provided, extract key
                const urlMatch = filepath.match(/https?:\/\/[^\/]+\/(.+)/);
                if (urlMatch && urlMatch[1]) {
                    s3Key = urlMatch[1];
                } else {
                    return { status: false, message: 'Invalid S3 file URL format' };
                }
            } else {
                // Remove UPLOAD_DIR_PATH prefix if present to get the key
                const uploadDirPath = process.env.STORAGE === STORAGE.S3 
                    ? (process.env.AWS_S3_BUCKET || '') 
                    : UPLOAD_DIR_PATH;
                
                if (uploadDirPath && filepath.startsWith(uploadDirPath)) {
                    s3Key = filepath.substring(uploadDirPath.length).replace(/^\/+/, '');
                } else {
                    // Assume filepath is just the S3 key (like /customers/file.jpg)
                    s3Key = filepath.replace(/^\/+/, '');
                }
            }
            
            if (!s3Key) {
                return { status: false, message: 'S3 key is required for file deletion' };
            }
            
            const s3Region = process.env.AWS_REGION || 'ap-south-1';
            
            // Initialize S3 client
            const s3Client = new S3Client({
                region: s3Region,
                credentials: process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY ? {
                    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
                    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
                } : undefined, // Will use IAM role if credentials not provided
            });
            
            // Delete from S3
            const command = new DeleteObjectCommand({
                Bucket: s3Bucket,
                Key: s3Key,
            });
            
            await s3Client.send(command);
            
            return { status: true, message: 'File deleted from S3 successfully!' };
        } catch (error: any) {
            return { 
                status: false, 
                message: error.message || 'Failed to delete file from S3' 
            };
        }
    } else {
        // Fallback to local file system deletion
        return new Promise((resolve) => {
            unlink(path.resolve(filepath), (err) => {
                if (err) {
                    resolve({ status: false, message: err.code === 'ENOENT' ? 'File does not exist.' : err.message })
                } else {
                    resolve({ status: true, message: 'File deleted successfully!' })
                }
            });
        });
    }
}

export const moveTempFileToUploads = async (filename:string,destination:string):Promise<{status:boolean, message:string}> => {

    if(process.env.STORAGE === STORAGE.S3) {
        const tempFilePath = path.resolve(TEMP_DIR_PATH+'/'+filename);
        const s3Bucket = process.env.AWS_S3_BUCKET;
        const s3Region = process.env.AWS_REGION || 'ap-south-1';
        
        try {
                // Read file from temp folder
                const fileContent = readFileSync(tempFilePath);
                
                // Determine content type based on file extension
                const ext = path.extname(filename).toLowerCase();
                const contentTypeMap: {[key: string]: string} = {
                    '.jpg': 'image/jpeg',
                    '.jpeg': 'image/jpeg',
                    '.png': 'image/png',
                    '.gif': 'image/gif',
                    '.webp': 'image/webp',
                };
                const contentType = contentTypeMap[ext] || 'application/octet-stream';
                
                // Remove leading slash from destination if present
                const s3Key = destination.startsWith('/') ? destination.substring(1) : destination;
                
                // Initialize S3 client
                const s3Client = new S3Client({
                    region: s3Region,
                    credentials: process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY ? {
                        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
                        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
                    } : undefined, // Will use IAM role if credentials not provided
                });
                
                // Upload to S3
                const command = new PutObjectCommand({
                    Bucket: s3Bucket,
                    Key: s3Key,
                    Body: fileContent,
                    ContentType: contentType,
                });
                
                await s3Client.send(command);
                
                // Delete temp file after successful upload
                await new Promise<void>((resolve, reject) => {
                    unlink(tempFilePath, (err) => {
                        if (err && err.code !== 'ENOENT') {
                            reject(err);
                        } else {
                            resolve();
                        }
                    });
                });
                
                return { status: true, message: 'File uploaded to S3 successfully!' };
            } catch (error: any) {
                return { 
                    status: false, 
                    message: error.message || 'Failed to upload file to S3' 
                };
            }
    }else{
        return new Promise((resolve) => {
            rename(path.resolve(TEMP_DIR_PATH+'/'+filename),path.resolve(UPLOAD_DIR_PATH+'/'+destination),(err) => {
                if (err) {
                    resolve({ status: false, message: err.code === 'ENOENT' ? 'File does not exist.' : err.message })
                } else {
                    resolve({ status: true, message: 'File moved successfully!' })
                }
            });
        })
    }
}

const renderEmail = async (input:SendEmailInput):Promise<string> => {
    const {subject, template, logo, data} = input
    const rootPath = path.join(__dirname, '..', '..'); // from shared/lib to src
    const body = await renderFile(
        path.join(rootPath, 'templates', 'emails', template+'.ejs'),
        data
    )
    return renderFile(
        path.join(rootPath, 'templates', 'layouts', 'main.ejs'),
        { ...data, subject, logo, body, appLogo: APP_LOGO }
    )
}

export const sendEmail = async (input:SendEmailInput):Promise<SentMessageInfo> => {
    const ctx = Context.getInstance(connection,schema)
    const {to, subject} = input
    const html = await renderEmail(input);
    return ctx.transporter.sendMail({
        from: process.env.APP_NAME+' <'+process.env.EMAIL_USER+'>',
        to, subject, html
    })
}

export const getLogoByAdmin = async (admin:Admin) => {
    const ctx = Context.getInstance(connection,schema)
    let logo = ''
    switch (admin.adminType) {
        case AdminType.GLOBAL:
            logo = APP_LOGO
            break
        case AdminType.BRAND:
            const brandAdmin:BrandAdmin = await ctx.brandAdmin.repository.findOne({
                relations: ['brand'],
                where: {adminId: admin.id}
            })
            logo = brandAdmin!.brand!.logo ? basePath+'/uploads'+UPLOAD_DIR.BRANDS+brandAdmin!.brand!.logo : '';
            break
        case AdminType.BRANCH:
            const gymAdmin:GymAdmin = await ctx.gymAdmin.repository.findOne({
                relations: ['gym'],
                where: {adminId: admin.id}
            })
            logo = gymAdmin!.gym!.logo ? basePath+'/uploads'+UPLOAD_DIR.GYMS+gymAdmin!.gym!.logo : '';
            break
    }
    return logo
}