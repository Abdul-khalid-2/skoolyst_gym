import {Entity, Column, BaseEntity, Index, ManyToOne, JoinColumn, Unique, PrimaryGeneratedColumn} from 'typeorm';
import {SubscriptionPlan} from "./SubscriptionPlan";
import {Permission} from "./Permission";

@Entity({ name: 'subscription_plan_permissions' })
@Unique("unique_subscription_plan_permissions", ["permissionId", "subscriptionPlanId"])
export class SubscriptionPlanPermission extends BaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column('uuid', { name: 'subscription_plan_id' })
    @Index()
    subscriptionPlanId!: string;

    @Column('uuid', { name: 'permission_id' })
    @Index()
    permissionId!: string;

    @ManyToOne(() => SubscriptionPlan, {
        nullable: false,
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
    })
    @JoinColumn({ name: 'subscription_plan_id' })
    subscriptionPlan!: SubscriptionPlan;

    @ManyToOne(() => Permission, {
        nullable: false,
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
    })
    @JoinColumn({ name: 'permission_id' })
    permission!: Permission;
}