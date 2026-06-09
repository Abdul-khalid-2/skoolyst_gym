import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    BaseEntity,
    ManyToOne,
    JoinColumn,
    Index,
} from 'typeorm';
import {IsInt, Length} from 'class-validator';
import {GymClassScheduleGroup} from './GymClassScheduleGroup';
import {GymClassWeeklySchedule} from './GymClassWeeklySchedule';

@Entity({name: 'order_gym_class_allotment'})
export class OrderGymClassAllotment extends BaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @JoinColumn({name: 'schedule_group_id'})
    @Column('uuid', {name: 'schedule_group_id'})
    @Index()
    scheduleGroupId!: string;

    @JoinColumn({name: 'schedule_id', referencedColumnName: 'id'})
    @Column('uuid', {name: 'schedule_id', nullable: true})
    @Index()
    scheduleId!: string;

    @Column({
        name: 'booked_for',
    })
    @Length(1, 50)
    @Index()
    bookedFor!: string;

    @Column({name: 'booked_time', type: 'time', nullable: true})
    @Index()
    bookedTime!: string;

    @Column({name: 'spots_allotted', default: 0})
    @IsInt()
    spotsAllotted!: number;

    @Column({name: 'recent_member_photos', type: 'jsonb', nullable: true, default: []})
    recentMemberPhotos?: object;

    @Column({name: 'external_id', nullable: true})
    externalId?: string;

    @Column({name: 'batch_no', nullable: true})
    batchNo?: string;

    @ManyToOne(() => GymClassScheduleGroup, (scheduleGroup: GymClassScheduleGroup) => scheduleGroup.orders, {
        nullable: false,
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
    })
    @JoinColumn({name: 'schedule_group_id', referencedColumnName: 'id'})
    scheduleGroup!: GymClassScheduleGroup;

    @ManyToOne((type: any) => GymClassWeeklySchedule, (schedule:GymClassWeeklySchedule) => schedule.orders, {
        nullable: false,
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
    })
    @JoinColumn({name: 'schedule_id', referencedColumnName: 'id'})
    schedule!: GymClassWeeklySchedule;
}
  