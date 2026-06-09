import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    BaseEntity,
    UpdateDateColumn,
    Index,
    ManyToOne,
    JoinColumn,
    Check,
    BeforeInsert,
    BeforeUpdate
} from 'typeorm';

import {IsBoolean, Length} from 'class-validator';
import {Brand} from './Brand';
import {DiscountOn, DiscountStatus, DiscountType} from "../../schema/discount/enum";
import {Admin} from "./Admin";

@Entity({name: 'discounts'})
export class Discount extends BaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column()
    @Length(1, 255)
    name!: string;

    @Column({ name: 'discount_type', enum: DiscountType, nullable: true })
    discountType!: DiscountType;

    @Column({ name: 'discount_on', enum: DiscountOn, nullable: true })
    discountOn!: DiscountOn;

    @JoinColumn({name: 'brand_id'})
    @Column('uuid', {name: 'brand_id'})
    @Index()
    brandId!: string;

    @Column({type: 'float', nullable: true})
    @Check('"percentage" BETWEEN 0 AND 100')
    percentage!: number;

    @Column({name: 'fixed_amount', type: 'float', nullable: true})
    fixedAmount!: number;

    @Column({name: 'currency', nullable: true})
    currency!: string;

    @Column({name: 'max_limit', type: 'float', nullable: true})
    maxLimit!: number;

    @Column({name: 'usage_count', nullable: true, default: 0})
    usageCount!: number;

    @Column({name: 'for_members', default: false})
    @IsBoolean()
    forMembers!: boolean;

    @Column({name: 'for_non_members', default: false})
    @IsBoolean()
    forNonMembers!: boolean;

    @CreateDateColumn({
        type: 'date',
        default: null,
        name: 'start_date'
    })
    startDate!: Date;

    @CreateDateColumn({
        type: 'date',
        name: 'end_date'
    })
    endDate!: Date;

    @Column('uuid', {name: 'membership_plan_ids', array: true, nullable: true})
    membershipPlanIds: string[] = [];

    @Column('uuid', {name: 'service_ids', array: true, nullable: true})
    serviceIds: string[] = [];

    @Column('uuid', {name: 'class_ids', array: true, nullable: true})
    classIds: string[] = [];

    @Column('uuid', {name: 'pos_product_ids', array: true, nullable: true})
    posProductIds: string[] = [];

    @Column({ enum: DiscountStatus, default: DiscountStatus.ACTIVE })
    status!: DiscountStatus;

    @Column('uuid', {name: 'created_by_id'})
    @Index()
    createdById!: string;

    @Column('uuid', {name: 'last_updated_by_id', nullable: true})
    @Index()
    lastUpdatedById: string;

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

    @Column({name: 'external_id', nullable: true})
    externalId?: string;

    @Column({name: 'batch_no', nullable: true})
    batchNo?: string;

    @BeforeInsert()
    @BeforeUpdate()
    validateDiscountType() {
        if (this.percentage && this.fixedAmount) {
            throw new Error('Only one discount type (percentage OR fixed amount) can be applied.');
        }

        if (this.percentage && !this.maxLimit) {
            throw new Error('A percentage discount must have a cap amount.');
        }
    }

    /**
     * Relations
     */
    @ManyToOne(() => Brand, {
        nullable: false,
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
    })
    @JoinColumn({name: 'brand_id'})
    brand!: Brand;

    @ManyToOne(() => Admin)
    @JoinColumn({ name: 'created_by_id', referencedColumnName: 'id' })
    createdBy!: Admin;

    @ManyToOne(() => Admin)
    @JoinColumn({ name: 'last_updated_by_id', referencedColumnName: 'id' })
    lastUpdatedBy!: Admin;
}
