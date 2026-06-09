import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    BaseEntity,
    UpdateDateColumn,
    OneToMany,
    Index,
    Generated, ManyToOne, JoinColumn,
} from 'typeorm';
import {Length, IsFQDN} from 'class-validator';

import {Age} from './root/Age';
import {GymClassIds} from './GymClassId';
import {GymClassScheduleGroup} from './GymClassScheduleGroup';
import {GymClassStatus, GymClassType} from "../../schema/gym-class/enum";
import {Brand} from "./Brand";
import {Admin} from "./Admin";
import {GymClassCategory} from "./GymClassCategory";

@Entity({name: 'gym_classes'})
export class GymClass extends BaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({name: 'name'})
    @Length(1, 150)
    name!: string;

    @Column({name: 'description', nullable: true})
    @Length(1, 1000)
    description?: string;

    @Column('uuid', {name: 'brand_id'})
    brandId!: string;

    @Column({
        name: 'class_type',
        type: 'enum',
        enum: GymClassType,
        default: GymClassType.ONSITE,
    })
    classType!: GymClassType;

    @Column({name: 'online_link', nullable: true})
    @IsFQDN()
    onlineLink!: string;

    @Column({type: 'text', array: true, nullable: true})
    images: string[] = [];

    @Column({
        name: 'status',
        type: 'enum',
        enum: GymClassStatus,
        default: GymClassStatus.ACTIVE,
    })
    status!: GymClassStatus;

    @Column({nullable: true})
    @Length(1, 1000)
    equipment?: string;

    @Column({name: 'equipment_link', nullable: true})
    @IsFQDN()
    equipmentLink!: string;

    @Column((type) => Age)
    age: Age;

    @Column('uuid', {name: 'gym_class_category_id', nullable: false})
    @Index()
    gymClassCategoryId: string;

    @Column({name: 'code', nullable: false})
    @Generated('uuid')
    code!: string;

    @Column({name: 'qr_code_updated_at', type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP(6)', nullable: true})
    qrCodeUpdatedAt!: Date;

    @Column({name: 'is_imported', default: false})
    isImported!: Boolean;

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

    @Column('uuid', {name: 'created_by_id'})
    @Index()
    createdById!: string;

    @Column('uuid', {name: 'last_updated_by_id', nullable: true})
    @Index()
    lastUpdatedById: string;

    /**
     * Relations
     */

    @ManyToOne(() => Brand, {
        nullable: false,
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
    })
    @JoinColumn({name: 'brand_id', referencedColumnName: 'id'})
    brand!: Brand;

    @OneToMany((type) => GymClassScheduleGroup, (scheduleGroup) => scheduleGroup.gymClass)
    scheduleGroup?: GymClassScheduleGroup[];

    @ManyToOne(() => Admin)
    @JoinColumn({ name:'created_by_id' })
    createdBy: Admin;

    @ManyToOne(() => Admin)
    @JoinColumn({ name: 'last_updated_by_id', referencedColumnName: 'id' })
    lastUpdatedBy!: Admin;

    // @OneToMany((type) => GymClassWeeklySchedule, (schedule) => schedule.gym)
    // schedule?: GymClassWeeklySchedule[];

    @OneToMany((type) => GymClassIds, (ids) => ids.gymClass)
    ids?: GymClassIds[];

    @ManyToOne(() => GymClassCategory, {
        nullable: false,
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
    })
    @JoinColumn({name: 'gym_class_category_id', referencedColumnName: 'id'})
    gymClassCategory!: GymClassCategory;

    // @OneToMany((type) => OrderGymClass, (orders) => orders.gymClass)
    // orders?: OrderGymClass[];

    // @OneToMany((type) => OrderGymClassAllotment, (gymClassAllotment) => gymClassAllotment.gymClass)
    // gymClassAllotment?: OrderGymClassAllotment[];

    // @OneToMany((type) => DeletedGymClass, (deletedGymClass) => deletedGymClass.gymClass)
    // deletedGymClass?: DeletedGymClass[];

    // @OneToMany((type) => GymClassMembershipPrices, (membershipPrices) => membershipPrices.gymClass)
    // gymClassMembershipPrices?: GymClassMembershipPrices[];
}
