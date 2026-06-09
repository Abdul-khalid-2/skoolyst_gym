import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    ManyToOne,
    OneToMany,
    ManyToMany,
    JoinColumn,
    JoinTable, BaseEntity, Index
} from 'typeorm';
import { MembershipPlanGroup } from './MembershipPlanGroup';
import { ChampionType, MembershipPlanStatus } from "../../schema/membership-plan/enum";
import { Length, MaxLength, IsOptional } from "class-validator";
import { PaymentPlan } from "./PaymentPlan";
import { Admin } from "./Admin";
import { Gym } from "./Gym";

@Entity({name: 'membership_plans'})
export class MembershipPlan extends BaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column()
    @Length(1, 50)
    name!: string;

    @Column({ nullable: true })
    @IsOptional()
    @MaxLength(250)
    description: string;

    @Column({ nullable: true })
    color: string;

    @Column({
        type: 'enum',
        enum: MembershipPlanStatus,
        default: MembershipPlanStatus.ACTIVE
    })
    status: MembershipPlanStatus;

    @Column({ default: false })
    trial: boolean;

    @Column({ default: true })
    visible: boolean;

    @Column({ name:'gender', nullable: true })
    gender: string;

    @Column({ name: 'min_age', nullable: true, type: 'int' })
    minAge: number;

    @Column({ name: 'max_age', nullable: true, type: 'int' })
    maxAge: number;

    @Column('uuid', { name: 'created_by_id', nullable: false })
    @Index()
    createdById!: string;

    @Column('uuid',{ name:'group_id' })
    groupId: string;

    @Column({ name: 'is_champion', nullable: false, default: false })
    isChampion: boolean;

    @Column({
        type: 'enum',
        enum: ChampionType,
        nullable: true,
        name: 'champion_type',
    })
    championType: ChampionType;

    @Column({ name: 'champ_app_id', nullable: true })
    champAppId: string;

    @Column('simple-array', { name: 'custom_gym_ids', nullable: true })
    customGymIds: string[];

    @Column({ name:'external_id', nullable: true })
    externalId: string;

    @Column({ name:'batch_no', nullable: true })
    batchNo: string;

    @Column({ name: 'grace_period_cancellation', default: 0 })
    gracePeriodCancellation: number;

    @Column({ name: 'grace_period_change', default: 0 })
    gracePeriodChange: number;

    @Column({ name: 'grace_period_transfer', default: 0 })
    gracePeriodTransfer: number;

    @Column({ name: 'grace_period_relocation', default: 0 })
    gracePeriodRelocation: number;

    @Column({ name: 'grace_period_early_renewal', default: 0 })
    gracePeriodEarlyRenewal: number;

    @Column('uuid',{ name:'last_updated_by_id', nullable: true })
    lastUpdatedById: string;

    @CreateDateColumn({
        type: 'timestamptz',
        default: () => 'CURRENT_TIMESTAMP(6)',
        name: 'created_at',
    })
    createdAt!: Date;

    @UpdateDateColumn({
        type: 'timestamptz',
        default: () => 'CURRENT_TIMESTAMP(6)',
        onUpdate: 'CURRENT_TIMESTAMP(6)',
        name: 'updated_at',
    })
    updatedAt!: Date;

    /**
     * Relations
     */
    @ManyToOne(() => MembershipPlanGroup)
    @JoinColumn({ name: 'group_id' })
    group: MembershipPlanGroup;

    @OneToMany(() => PaymentPlan, (paymentPlans) => paymentPlans.membershipPlan)
    paymentPlans: PaymentPlan[];

    @ManyToOne(() => Admin)
    @JoinColumn({ name: 'created_by_id', referencedColumnName: 'id' })
    createdBy!: Admin;

    @ManyToOne(() => Admin)
    @JoinColumn({ name: 'last_updated_by_id', referencedColumnName: 'id' })
    lastUpdatedBy!: Admin;

    @ManyToMany(() => Gym)
    @JoinTable({
        name: 'membership_plan_gyms', // name of the join table
        joinColumn: { name: 'membership_plan_id', referencedColumnName: 'id' },
        inverseJoinColumn: { name: 'gym_id', referencedColumnName: 'id' }
    })
    customGyms: Gym[];
}
