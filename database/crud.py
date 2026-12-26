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

    db.create_tables([User, Product])


def get_user(login: str):
    user = User.get_or_none(User.login == login)
    print(user)
    return user


def create_product(title, description, price, picture):
    product = Product.create(title=title, description=description, price=price, picture=picture)

    return product




def get_all_products() :
    products = Product.select()

    return products



if __name__ == '__main__':

    create_tables()
    prod_1 = create_product(title="PHONE",
                            description="phone desck", 
                            price=100, 
                            picture="https://www.mobicom.ru/upload/iblock/74f/bnv28bzatmmb2sd0229jop0f3wmgc0a8.jpeg")

    prod_2 = create_product(title="PHONE 16e",
                            description="phone desck iphone e",
                            price=900,
                            picture="https://images.biggeek.ru/1/870/393d/31497-65416e_Grey@2x.jpg")

    products = get_all_products()
    for prod in products:
        print(prod.title)
        print(prod.price)

        # python -m database.crud
