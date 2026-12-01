<?php

namespace App\Domain\Suppliers\Enums;

enum SupplierCategory: string
{
    case Construction = 'construction';
    case Hardware = 'hardware';
    case Electrical = 'electrical';
    case Plumbing = 'plumbing';
    case Safety = 'safety';
    case Office = 'office';
    case Technology = 'technology';
    case Cleaning = 'cleaning';
    case Food = 'food';
    case Furniture = 'furniture';
    case Machinery = 'machinery';
    case Services = 'services';

    public function label(): string
    {
        return match ($this) {
            self::Construction => 'Materiales de construcción',
            self::Hardware => 'Ferretería',
            self::Electrical => 'Material eléctrico',
            self::Plumbing => 'Plomería',
            self::Safety => 'Seguridad industrial',
            self::Office => 'Papelería y oficina',
            self::Technology => 'Tecnología',
            self::Cleaning => 'Limpieza',
            self::Food => 'Alimentos y bebidas',
            self::Furniture => 'Mobiliario',
            self::Machinery => 'Maquinaria y renta de equipo',
            self::Services => 'Servicios',
        };
    }
}
