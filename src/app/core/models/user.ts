// The logged-in user, as the app knows them (read from the access token)
export interface User {
    _id?: string;
    name: string;
    email: string;
}

// What the register form sends: POST /auth/register
export interface RegisterUserDto {
    name: string;
    email: string;
    password: string;
}

// What the login form sends: POST /auth/login
export interface LoginUserDto {
    email: string;
    password: string;
}
