from .config import db
from .models import User, Product




def create_user(login: str, password: str) -> User:
    """
    Создание пользователя

    :param username:
    :param password:
    :return:
    """
    user = User(login=login)
    user.set_password(password=password)

    user.save()
    return user

def create_tables():
    db.connect()

    db.create_tables([User])

def get_user(login: str):
    user = User.get_or_none(User.login == login)
    print(user)
    return user


def create_product(title, description, price, picture):
    product = Product.create(title=title, description=description, price=price, picture=picture)

    return product

def get_all_products():
    products = Product.select()

    return products
