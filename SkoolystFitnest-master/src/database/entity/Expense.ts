import {
    Entity,
    Column,
    PrimaryColumn,
    BaseEntity,
    ManyToOne,
    JoinColumn,
    Index,
    CreateDateColumn,
    UpdateDateColumn,
    PrimaryGeneratedColumn
} from 'typeorm';
import {ExpenseCategory} from "./ExpenseCategory";
import {IsDate} from "class-validator";
import {Admin} from "./Admin";
import {GlobalStatusType} from "../../schema/root/enum";
import {Gym} from "./Gym";

@Entity({ name: 'expenses' })
export class Expense extends BaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column("uuid", { name: 'category_id' , nullable: true })
    @Index()
    categoryId!: string;

    @JoinColumn({ name: 'gym_id' })
    @Column({ name: 'gym_id' })
    gymId: string;

    @Column('decimal', {name: 'amount', precision: 16, scale: 3})
    amount!: number;

    @Column({name: 'currency_code'})
    currencyCode: string;

    @Column({name: 'currency_symbol'})
    currencySymbol: string;

    @Column('date', {name: 'date'})
    @IsDate()
    date!: Date;

    @Column({
        type: 'enum',
        enum: GlobalStatusType,
        default: GlobalStatusType.ACTIVE
    })
    status!: GlobalStatusType;

    @Column('uuid', {name: 'created_by_id', nullable: true})
    createdById!: string;

    @Column('uuid', { name: 'last_updated_by_id', nullable: true })
    lastUpdatedById?: string;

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
    @ManyToOne(() => Admin)
    @JoinColumn({name: 'created_by_id'})
    createdBy: Admin;

    @ManyToOne(() => Admin)
    @JoinColumn({ name: 'last_updated_by_id', referencedColumnName: 'id' })
    lastUpdatedBy!: Admin;

    @ManyToOne(() => Gym)
    @JoinColumn({name: 'gym_id'})
    gym: Gym;

    @ManyToOne(() => ExpenseCategory)
    @JoinColumn({ name: 'category_id' })
    expenseCategory!: ExpenseCategory;
}