import {
    Entity,
    Column,
    PrimaryGeneratedColumn,
    BaseEntity,
    ManyToOne, JoinColumn, OneToOne, CreateDateColumn
} from 'typeorm';
import {Membership} from "./Membership";
import {FreezeType} from "./FreezeType";
import {Status} from "./root/enums";
import {FrozenStatus} from "../../schema/frozen-membership/enum";

@Entity({ name: 'frozen_memberships' })
export class FrozenMembership extends BaseEntity {
    @PrimaryGeneratedColumn('uuid', { name: 'id' })
    id: string;

    @Column('uuid',{ name: 'membership_id' })
    membershipId: string;

    @Column('uuid',{ name: 'frozen_by_id', nullable: true })
    frozenById?: string;

    @Column({ name: 'freeze_price', nullable: true })
    freezePrice?: number;

    @Column({ name: 'freeze_no_days', nullable: true })
    freezeNoDays?: number;

    @Column({ name: 'freeze_date', type: 'date', nullable: true })
    freezeDate?: Date;

    @Column({ name: 'unfreeze_date', type: 'date', nullable: true })
    unfreezeDate?: Date;

    @Column('uuid',{ name: 'freeze_type_id', nullable: true })
    freezeTypeId?: string;

    @Column({ name: 'post_freeze_date', type: 'date', nullable: true })
    postFreezeDate?: Date;

    @Column({
        type: 'enum',
        enum: FrozenStatus,
        name: 'status'
    })
    status: FrozenStatus;

    @Column({ name: 'freeze_batch', nullable: true })
    freezeBatch?: string;

    @Column({ name: 'freeze_type_name', nullable: true })
    freezeTypeName?: string;

    @CreateDateColumn({
        type: 'timestamptz',
        default: () => 'CURRENT_TIMESTAMP(6)',
        name: 'created_at',
    })
    createdAt!: Date;

    /**
     * Relations
     */

    @ManyToOne(() => Membership)
    @JoinColumn({ name: 'membership_id' })
    membership: Membership;

    @ManyToOne(() => FreezeType)
    @JoinColumn({ name: 'freeze_type_id' })
    freezeType: FreezeType;

}