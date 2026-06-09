import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    BaseEntity,
    UpdateDateColumn,
    JoinColumn,
    Index,
    Unique,
} from 'typeorm';
import {IsDate} from 'class-validator';
import {GymClassAttendStatus} from "../../schema/attend-gym-class/enum";

@Entity({name: 'attend_gym_class'})
@Unique("unique_customer_attendance", ["customerId", "orderGymClassId"])
export class AttendGymClass extends BaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column('uuid', {name: 'customer_id'})
    @Index()
    customerId!: string;

    @JoinColumn({name: 'schedule_group_id', referencedColumnName: 'id'})
    @Column('uuid', {name: 'schedule_group_id'})
    @Index()
    scheduleGroupId!: string;

    @JoinColumn({name: 'schedule_id', referencedColumnName: 'id'})
    @Column('uuid', {name: 'schedule_id', nullable: true})
    @Index()
    scheduleId!: string;

    @Column('date', {name: 'booked_for'})
    @IsDate()
    bookedFor!: Date;

    @Column({name: 'booked_time', type: 'time'})
    @Index()
    bookedTime!: string;

    @Column({name: 'status', type: 'enum', enum: GymClassAttendStatus, default: GymClassAttendStatus.ATTENDED})
    status!: GymClassAttendStatus;

    @Column('uuid', {name: 'order_gym_class_id', nullable: true})
    @Index()
    orderGymClassId!: string;

    @Column({name: 'external_id', nullable: true})
    externalId?: string;

    @Column({name: 'batch_no', nullable: true})
    batchNo?: string;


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

}
  