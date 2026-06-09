import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    ManyToOne,
    CreateDateColumn,
    UpdateDateColumn,
    JoinColumn, Index, BaseEntity
} from 'typeorm';
import { Brand } from './Brand';
import { Status } from "./root/enums";
import { Admin } from "./Admin";

@Entity('freeze_types')
export class FreezeType extends BaseEntity {

    @PrimaryGeneratedColumn('uuid', { name: 'id' })
    id: string;

    @Column({ name: 'name' })
    name: string;

    @Column({ name: 'description', nullable: true })
    description: string;

    @Column({ name: 'brand_id', nullable: true })
    brandId: string;

    @Column('float', { name: 'price' })
    price: number;

    @Column({ name: 'currency', nullable: true })
    currency?: string;

    @Column({ name: 'number_days' })
    numberDays: number;

    @Column({
        type: 'enum',
        enum: Status,
        default: Status.ACTIVE,
        name: 'status'
    })
    status: Status;

    @Column('uuid', {name: 'created_by_id', nullable: false})
    @Index()
    createdById!: string;

    @Column('uuid', {name: 'last_updated_by_id', nullable: true})
    lastUpdatedById!: string;

    @Column({ name: 'external_id', nullable: true })
    externalId?: string;

    @Column({ name: 'batch_no', nullable: true })
    batchNo?: string;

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

    @ManyToOne(() => Brand)
    @JoinColumn({ name: 'brand_id' })
    brand: Brand;

    @ManyToOne(() => Admin)
    @JoinColumn({ name: 'created_by_id', referencedColumnName: 'id' })
    createdBy!: Admin;

    @ManyToOne(() => Admin)
    @JoinColumn({ name: 'last_updated_by_id', referencedColumnName: 'id' })
    lastUpdatedBy!: Admin;
}
