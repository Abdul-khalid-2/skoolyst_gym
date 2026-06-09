import {Entity, PrimaryGeneratedColumn, Column, BaseEntity} from 'typeorm';
import {Length} from 'class-validator';
import {Status} from "./root/enums";

@Entity({name: 'service_categories'})
export class ServiceCategory extends BaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({name: 'name'})
    @Length(1, 25)
    name!: string;

    @Column({
        name: 'status',
        type: 'enum',
        enum: Status,
        default: Status.ACTIVE,
    })
    status!: Status;
}
