import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    BaseEntity,
    Index,
    ManyToOne,
    JoinColumn
} from 'typeorm';
import {Status} from "./root/enums";
import {Brand} from "./Brand";
import {Admin} from "./Admin";
import {Length} from "class-validator";

@Entity({name: 'membership_plan_groups'})
export class MembershipPlanGroup extends BaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({length: 50})
    @Length(1, 50)
    name!: string;

    @Column({ nullable: true })
    description: string;

    @Column('uuid', { name: 'brand_id', nullable: true })
    @JoinColumn({name: 'brand_id'})
    @Index()
    brandId!: string;

    @Column('uuid',{ name: 'admin_id' })
    adminId: string;

    @Column({
        name: 'status',
        type: 'enum',
        enum: Status,
        default: Status.ACTIVE,
    })
    status!: Status;

    @Column({ name:'external_id', nullable: true })
    externalId: string;

    @Column({ name:'batch_no', nullable: true })
    batchNo: string;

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

    @ManyToOne(() => Brand, {
        nullable: false,
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
    })
    @JoinColumn({name: 'brand_id', referencedColumnName: 'id'})
    brand!: Brand;

    @ManyToOne(() => Admin)
    @JoinColumn({ name: 'admin_id', referencedColumnName: 'id' })
    createdBy!: Admin;

    @ManyToOne(() => Admin)
    @JoinColumn({ name: 'last_updated_by_id', referencedColumnName: 'id' })
    lastUpdatedBy!: Admin;
}