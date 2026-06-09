import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    BaseEntity,
} from 'typeorm';
import {Length} from 'class-validator';

@Entity({name: 'gym_class_categories'})
export class GymClassCategory extends BaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({name: 'name'})
    @Length(1, 150)
    name!: string;
}
