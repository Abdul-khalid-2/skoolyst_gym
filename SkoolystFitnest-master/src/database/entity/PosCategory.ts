import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    BaseEntity,
    UpdateDateColumn,
    OneToMany,
    Index, ManyToOne, JoinColumn,
} from 'typeorm';
import {Length} from 'class-validator';
import { PosProduct } from './PosProduct';
import {PosStatus} from "../../schema/pos-category/enum";
import {Admin} from "./Admin";

@Entity({name: 'pos_categories'})
export class PosCategory extends BaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({name: 'name'})
    @Length(1, 150)
    name!: string;

    @Column({name: 'description', nullable: true})
    @Length(1, 1000)
    description?: string;

    @Column({name: 'image', nullable: true})
    image?: string;

    @Column({
        name: 'status',
        type: 'enum',
        enum: PosStatus,
        default: PosStatus.ACTIVE,
    })
    status!: PosStatus;

    @Column('uuid', {name: 'brand_id'})
    @Index()
    brandId!: string;

    @Column('uuid', {name: 'created_by_id', nullable: true})
    createdById?: string;

    @Column('uuid', {name: 'last_updated_by_id', nullable: true})
    lastUpdatedById: string;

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

    /**
     * Relations
     */

    @OneToMany((type) => PosProduct, (posProducts) => posProducts.posCategory)
    public posProducts!: PosProduct[];

    @ManyToOne(() => Admin)
    @JoinColumn({ name: 'created_by_id', referencedColumnName: 'id' })
    createdBy!: Admin;

    @ManyToOne(() => Admin)
    @JoinColumn({ name: 'last_updated_by_id', referencedColumnName: 'id' })
    lastUpdatedBy!: Admin;
}
