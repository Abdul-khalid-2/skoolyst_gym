import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    BaseEntity,
    Index,
    JoinColumn,
    ManyToOne,
} from 'typeorm';
import {GymClassScheduleGroup} from './GymClassScheduleGroup';

@Entity({name: 'gym_class_membership_prices'})
export class GymClassMembershipPrices extends BaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @JoinColumn({name: 'schedule_group_id', referencedColumnName: 'id'})
    @Column('uuid', {name: 'schedule_group_id', nullable: false})
    @Index()
    scheduleGroupId!: string;

    @Column({name: 'membership_plan_ids', type: 'simple-array', nullable: true})
    membershipPlanIds: string[] = [];

    @Column('decimal', {name: 'price', precision: 16, scale: 3, default: 0})
    price!: number;

    @ManyToOne((type: any) => GymClassScheduleGroup, (scheduleGroup: GymClassScheduleGroup) => scheduleGroup.gymClassMembershipPrices, {
        nullable: false,
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
    })
    @JoinColumn({name: 'schedule_group_id', referencedColumnName: 'id'})
    scheduleGroup!: GymClassScheduleGroup;
}
  