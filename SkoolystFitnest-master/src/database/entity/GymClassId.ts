import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    BaseEntity,
    UpdateDateColumn,
    ManyToOne,
    JoinColumn,
    Index,
} from 'typeorm';
import {IsDate} from 'class-validator';
import {GymClass} from './GymClass';

@Entity({name: 'gym_class_ids'})
@Index(['gymClassId', 'bookedFor', 'bookedTime'], {unique: true})
export class GymClassIds extends BaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @JoinColumn({name: 'gym_class_id', referencedColumnName: 'id'})
    @Column('uuid', {name: 'gym_class_id'})
    gymClassId!: string;

    @Column('date', {name: 'booked_for'})
    @IsDate()
    bookedFor!: Date;

    @Column({name: 'booked_time', type: 'time'})
    bookedTime!: string;

    @Column({name: 'rating_score', type: 'float', default: 0.0})
    ratingScore!: number;

    @CreateDateColumn({
        type: 'timestamptz',
        default: () => 'CURRENT_TIMESTAMP(6)',
        name: 'created_at',
    })
    createdAt!: Date;

    /**
     * DB last update time.
     */
    @UpdateDateColumn({
        type: 'timestamptz',
        default: () => 'CURRENT_TIMESTAMP(6)',
        onUpdate: 'CURRENT_TIMESTAMP(6)',
        name: 'updated_at',
    })
    updatedAt!: Date;

    /**
     *  Relations
     */

    @ManyToOne((type: any) => GymClass, (gymClass: { ids: any }) => gymClass.ids, {
        nullable: false,
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
    })
    @JoinColumn({name: 'gym_class_id', referencedColumnName: 'id'})
    gymClass!: GymClass;
}
