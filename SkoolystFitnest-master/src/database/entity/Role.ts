import { Entity, PrimaryGeneratedColumn, Column, BaseEntity, OneToMany, Index } from 'typeorm';
import { Length } from 'class-validator';
import { RolePermission } from './RolePermission';

@Entity({ name: 'roles' })
export class Role extends BaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({ name: 'name' })
    @Length(1, 20)
    @Index()
    name!: string;

    @Column()
    status!: string;

    /**
     * Relations
     */
    @OneToMany((type) => RolePermission, (rolesPermissions) => rolesPermissions.role)
    rolesPermissions!: RolePermission[];
}
