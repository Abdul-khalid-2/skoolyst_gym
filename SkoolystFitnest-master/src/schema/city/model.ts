import BaseModel from "../baseModel";
import {City as CityEntity} from "../../database/entity/City";
import {createLoaders} from "../admin/loaders";
import {first} from "lodash";
import {Gym} from "../../database/entity/Gym";
import {Brand} from "../../database/entity/Brand";

export default class City extends BaseModel {
    repository: any;
    connection: any;
    loaders: any;

    constructor(connection: any, context: any) {
        super(connection, connection.getRepository(CityEntity), context);
        this.loaders = createLoaders(this);
    }

    async getCities(countryId:string) {
        const list = await this.repository.findBy({countryId})
        return { list }
    }

    async authCities() {
        const { auth } = this.context
        let countryId
        if(auth?.gyms.length){
            const gym:Gym = await this.context.gym.repository.findOne({
                relations: ['brand'],
                where: {id: first(auth?.gyms)}
            })
            countryId = gym.brand.countryId
        } else {
            const brand:Brand = await this.context.brand.repository.findOneBy({id:first(auth?.brands)})
            countryId = brand.countryId
        }
        const list = await this.repository.findBy({countryId})
        return { list }
    }

}