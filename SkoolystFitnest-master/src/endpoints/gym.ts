import {Request, Response} from "express";
import Context from "../schema/context";
import connection from "../ormconfig";
import schema from "../shared/directives/loadSchema";
import {Not} from "typeorm";

export const isGymPrefixUnique = async (req:Request, res:Response) => {
    if(!req.query.prefix){
        return res.status(200).json({
            status: false,
            message: 'Prefix is required.',
        });
    }
    const ctx = Context.getInstance(connection,schema,req,req.user)
    const prefixCount = await ctx.gym.repository.count({
        where: {prefix:req.query.prefix, id: req.query.gymId ? Not(req.query.gymId) : undefined}
    })
    return res.status(200).json({status: !prefixCount})
}