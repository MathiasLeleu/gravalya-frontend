export interface IRegisterPayload {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export interface IRegisterResponse {
  message: string;
}

export interface ILoginPayload {
  email: string;
  password: string;
}

export interface ILoginResponse {
  token: string;
  user: {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
    role: "user" | "admin";
  };
}

export interface IMeResponse {
  user: {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
    role: "user" | "admin";
  };
}

export interface IUser {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
    role: "user" | "admin";
}

export interface IUserOrderLine {
    id: number;
    orderId: number;
    productId: number;
    quantity: number;
    unitPrice: number;
    unitWeight: number;
    customization?: IProductCustomization;
    product: {
        name: string;
    };
}

export interface IUserOrderRelayPoint {
    relayPointId: string;
    relayPointName: string;
    relayPointAddress: string;
    relayPointPostalCode: string;
    relayPointCity: string;
    relayPointCountry: string;
}

export interface IUserOrder {
    id: number;
    statut: "EN_ATTENTE" | "EN_PREPARATION" | "CONFIRMEE" | "EXPEDIEE" | "LIVREE" | "ANNULEE";
    orderNumber: string;
    customerEmail: string;
    amount: number;
    totalWeight: number;
    shippingCost: number;
    shippingMethodId: number;
    shippingRateId: number | null;
    userId: number | null;
    shippingFirstName: string;
    shippingLastName: string;
    shippingCountry: string;
    shippingAddress: string;
    shippingAddress2: string | null;
    shippingPostalCode: string;
    shippingCity: string;
    shippingPhone: string;
    created_at: string;
    orderLines: IUserOrderLine[];
    orderRelayPoint: IUserOrderRelayPoint | null;
}

export interface IUserDetails extends IUser {
    orders: IUserOrder[];
}

export interface ICategory {
  id: number;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  bannerUrl: string;
  products?: {
    id: number;
  }[];
}

export interface IPicture {
    id: number;
    url: string;
    cloudinaryPublicId?: string | null;
    alt: string;
    isMain: boolean;
}

export interface ICloudinaryImage {
    publicId: string;
    url: string;
    format: string;
    width: number;
    height: number;
    bytes: number;
    createdAt: string;
    folder: string;
}

export interface ICloudinaryImagesResponse {
    images: ICloudinaryImage[];
    nextCursor: string | null;
}

export interface IProductCustomizationOptions {
    colors?: string[];
    text?: {
        enabled: boolean;
        label?: string;
        required?: boolean;
        maxLength?: number;
        placeholder?: string;
    };
}

export interface IProductCustomization {
    color?: string;
    text?: string;
}

export interface IProduct {
    id: number;
    name: string;
    description: string;
    price: string;
    weight: string;
    height: string;
    length: string;
    width: string;
    stockQuantity: number;
    madeToOrder: boolean;
    customizationOptions: IProductCustomizationOptions;
    active: boolean;
    categoryId: number;
    category: ICategory;
    categories: ICategory[];
    pictures: IPicture[];
}

export interface ICreateProductForm {
    name: string;
    description: string;
    price: string;
    weight: string;
    height: string;
    length: string;
    width: string;
    stockQuantity: string;
    categoryId: string;
    categoryIds: string[];
    madeToOrder: boolean;
    customizationColors: string;
    customizationTextEnabled: boolean;
    customizationTextLabel: string;
    customizationTextRequired: boolean;
    customizationTextMaxLength: string;
    customizationTextPlaceholder: string;
}

export interface ICreateProductPayload {
    name: string;
    description: string;
    price: number;
    weight: number;
    height: number;
    length: number;
    width: number;
    stockQuantity: number;
    categoryId: number;
    categoryIds: number[];
    madeToOrder: boolean;
    customizationOptions: IProductCustomizationOptions;
}

export interface IEditProductForm {
    name: string;
    description: string;
    price: string;
    weight: string;
    height: string;
    length: string;
    width: string;
    stockQuantity: string;
    categoryId: string;
    categoryIds: string[];
    madeToOrder: boolean;
    customizationColors: string;
    customizationTextEnabled: boolean;
    customizationTextLabel: string;
    customizationTextRequired: boolean;
    customizationTextMaxLength: string;
    customizationTextPlaceholder: string;
}

export interface ICreateOrderPayload {
    items: {
        productId: number;
        quantity: number;
        customization?: IProductCustomization;
    }[];
    shippingMethodId: number;
    shippingFirstName: string;
    shippingLastName: string;
    shippingCountry: string;
    shippingAddress: string;
    shippingAddress2?: string;
    shippingPostalCode: string;
    shippingCity: string;
    shippingPhone: string;
    shippingOptionCode?: string;
    relayPoint?: {
        relayPointId: string;
        relayPointName: string;
        relayPointAddress: string;
        relayPointPostalCode: string;
        relayPointCity: string;
        relayPointCountry: string;
    };
}

export interface IShippingMethod {
    id: number;
    name: string;
    carrier: string;
    deliveryType: string;
}

export interface IShippingRate {
    id: number;
    shippingMethodId: number;
    minWeight: string;
    maxWeight: string;
    cost: string;
}

export interface IRelayPoint {
    relayPointId: string;
    relayPointName: string;
    relayPointAddress: string;
    relayPointPostalCode: string;
    relayPointCity: string;
    relayPointCountry: string;
    carrier: string;
    distance: number | null;
    openingHours: unknown[];
}

export interface IShippingOption {
    code: string;
    name: string;
    carrier: {
        code: string;
        name: string;
    };
    product: {
        code: string;
        name: string;
    };
    functionalities: {
        last_mile: string;
    };
    requirements: {
        fields: string[];
        is_service_point_required: boolean;
    };
    quotes: {
        price: {
            total: {
                value: string;
                currency: string;
            };
        };
        lead_time: number | null;
    }[];
}