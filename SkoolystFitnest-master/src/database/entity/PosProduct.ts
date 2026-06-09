import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    BaseEntity,
    UpdateDateColumn,
    ManyToOne,
    JoinColumn,
    OneToMany,
    Index,
} from 'typeorm';
import {IsInt, Length} from 'class-validator';
import {PosCategory} from './PosCategory';
//import {PosOrderItem} from './PosOrderItem';
import {PosStatus} from "../../schema/pos-category/enum";
import {Gym} from "./Gym";

@Entity({name: 'pos_products'})
export class PosProduct extends BaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({name: 'name'})
    @Length(1, 150)
    name!: string;

    @Column({name: 'description', nullable: true})
    @Length(1, 1000)
    description?: string;

    @Column({type: 'text', array: true})
    images: string[] = [];

    @Column('decimal', {precision: 16, scale: 3, default: 0})
    price!: number;

    @Column()
    @Length(1, 75)
    sku!: string;

    @Column({name: 'quantity', default: 0})
    @IsInt()
    quantity!: number;

    @JoinColumn({name: 'pos_category_id'})
    @Column('uuid', {name: 'pos_category_id'})
    @Index()
    posCategoryId!: string;

    @Column({
        name: 'status',
        type: 'enum',
        enum: PosStatus,
        default: PosStatus.ACTIVE,
    })
    status!: PosStatus;

    @Column('uuid', {name: 'gym_id'})
    @Index()
    gymId!: string;

    @Column({name: 'vat_adjusted', default: false})
    vatAdjusted!: Boolean;

    @Column({name: 'barcode', nullable: true})
    barcode: string;

    @Column('uuid', {name: 'created_by_id', nullable: true})
    createdById?: string;

    @Column('uuid', {name: 'last_updated_by', nullable: true})
    lastUpdatedById?: string;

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

    @ManyToOne((type: any) => PosCategory, (posCategory: { posProducts: any }) => posCategory.posProducts, {
        nullable: false,
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
    })
    @JoinColumn({name: 'pos_category_id'})
    posCategory!: PosCategory;

    @ManyToOne((type: any) => Gym, {
        nullable: false,
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
    })
    @JoinColumn({ name: 'gym_id', referencedColumnName: 'id' })
    gym!: Gym;

    // @OneToMany((type) => PosOrderItem, (items: any) => items.posProduct)
    // items?: PosOrderItem[];
}
