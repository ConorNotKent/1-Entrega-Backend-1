
const fs = require("fs/promises");
const crypto = require("crypto");
const path = require("path");
const express = require('express')
const app = express()
const port = 8080
let filePathProducts=path.join(__dirname,"products.json")
const filePathCarts=path.join(__dirname,"carts.json")
app.use(express.json())

class ProductManager{
    constructor(filePathProducts){
        this.filePathProducts=filePathProducts
    }
    async #readFile(){
        try {
            const data=await fs.readFile(this.filePathProducts, "utf-8")
            return JSON.parse(data)
        } catch (error) {
            if(error.code==="ENOENT")
                return []
        }
    }

    async #saveFile(products){
        try {
            await fs.writeFile(this.filePathProducts, JSON.stringify(products))
        } catch (error) {
            console.error("No se pudo guardar la informacion")
        }
    }

    #generateId(){
        return crypto.randomUUID()
    }

    async getProducts(){
        try {
            const products=await this.#readFile()
            return products
        } catch (error) {
            throw new Error("No se pueden leer los productos")
        }
    }

    async getProductbyId(idProducto){
        try {
            if (!idProducto){
                console.log("No se proporcionado ningun Id")
            }
            const products=await this.#readFile()
            const productoEncontrado= products.find(producto => producto.id===idProducto)
            if (!productoEncontrado){
                throw new Error("No hay producto con ese ID");
            }else{
                return productoEncontrado                
            }

        } catch (error) {
            throw new Error("No se ha encontrado el producto");
        }
    }

    async addProduct(title, description, code, price, status, stock, category){
            
        try {
        const products=await this.#readFile()
        if (!title || !description ||!code || !price ||!status || !stock || !category){
            throw new Error("Hay uno o mas campos sin completar");
        }else{
            let productoNuevo={
                title, 
                description, 
                code, 
                price, 
                status, 
                stock, 
                category,
                id:this.#generateId()
        }
        products.push(productoNuevo)            
        }
        await this.#saveFile(products)
        return products

        } catch (error) {
            throw new Error("Hay uno o mas campos sin completar")
        }
       
    }

    async updateProduct(updateInfo, idModificar){
        try {
            if(!updateInfo){
                throw new Error("No se ha agregado ninguna informacion nueva")
            }
        const products= await this.#readFile()
        let indexEncontrado= products.findIndex((b)=> b.id === idModificar)

        if(indexEncontrado===-1){
            throw new Error("Index no encontrado");
            
        }
        const productoModificado={
            ...products[indexEncontrado],
            ...updateInfo,
        }

        products[indexEncontrado]=productoModificado
        await this.#saveFile(products)
        return productoModificado
        } catch (error) {
            throw new Error("no se pudo modificar el objeto"); 
        }

    }

    async deleteProduct(idDelete){
        try {
        const products=await this.#readFile()
            if(!idDelete){
                throw new Error("id no encontrado");
            }
        
        const listaFiltrada= products.filter((producto)=> producto.id !== idDelete)

        if(listaFiltrada.length ===products.length ){
            throw new Error("id no valido");
        }else{
        await this.#saveFile(listaFiltrada)
        return listaFiltrada
            
        } }
        catch (error) {
            throw new Error("No se pudo eliminar el objeto")
        }
    }
}


class CartManager{
    constructor(filePathCarts,filePathProducts){
        this.filePathCarts=filePathCarts
        this.filePathProducts=filePathProducts
    }

    async #readFile(filepath){
        try {
        const data=await fs.readFile(filepath,"utf-8")
        return JSON.parse(data)            
        } catch (error) {
            return []
        }
    }

    async #saveFile(carts){
        try {
            await fs.writeFile(this.filePathCarts, JSON.stringify(carts))
        } catch (error) {
            console.error("No se pudo salvar el carrito")
        }
    }

    #generateId(){
        return crypto.randomUUID()
    }

    async createCart(){

        try {
        const carts= await this.#readFile(this.filePathCarts)
        const nuevoCart={
            id:this.#generateId(),
            products:[]
        }
        carts.push(nuevoCart)
        await this.#saveFile(carts)
        return carts            
        } catch (error) {
            console.error("No se pudo generar el nuevo carrito")
        }
    }
    async getCartbyId(id){
        try {
            const carts=await this.#readFile(this.filePathCarts)
            const cartSeleccionado= carts.find(cart=>cart.id===id)
            if(!cartSeleccionado){
                throw new Error("Id no encontrado")
            }else{
              return cartSeleccionado  
            }
        } catch (error) {
            throw new Error("No se ha encontrado el carrito")
        }
    }

    async addProductsToCarts(idCart,idProduct){
        try {
        const carts= await this.#readFile(this.filePathCarts)
        const products= await this.#readFile(this.filePathProducts)
        const carritoSeleccionado= carts.find(cart=>cart.id===idCart)
        const productoSeleccionado=products.find(product=>product.id===idProduct)
        if(!carritoSeleccionado){
            throw new Error("No se ha encontrado el carrito"); 
        }
        if(!productoSeleccionado){
            throw new Error("No se ha encontrado el producto");            
        }
            const productosDeCarrito=carritoSeleccionado.products
            let chequeoProductos= productosDeCarrito.find(producto => producto.idProduct===idProduct)

            if(chequeoProductos){
                chequeoProductos.quantity=chequeoProductos.quantity+1
            }else{
            const nuevoProducto={
                    idProduct,
                    quantity:1
            }          
            productosDeCarrito.push(nuevoProducto)          
            
        }
        await this.#saveFile(carts)
        return carts        
        } catch (error) {
            throw new Error("No se pudo agregar el producto");
        }

    }
}



const cartManager=new CartManager(filePathCarts,filePathProducts)
const productManager=new ProductManager(filePathProducts)


app.get('/api/products/', async (req, res) => {
    try {
        const products=await productManager.getProducts()
        res.json(products)
    } catch (error) {
        res.status(400).json({"error":" no se pudo acceder a la lista"})
    }

})

app.get('/api/products/:id', async (req, res) => {
    try {
        const {id}= req.params
        const findID=await productManager.getProductbyId(id)
        res.json(findID)
    } catch (error) {
        res.status(400).json({"error":" no se encontro elemeneto con dicho Id"})
    }

})

app.post('/api/products/', async (req, res) => {
    try {
        const {title, description, code, price, status, stock, category}=req.body
        const objetoAPostear= await productManager.addProduct(title, description, code, price, status, stock, category)
        res.json(objetoAPostear)
    } catch (error) {
        res.status(400).json({"error":" no se pudo agregar el nuevo producto"})
    }
})

app.put('/api/products/:id', async (req, res) => {

    try {
        const {id}=req.params
        const productoModificado2=await productManager.updateProduct(req.body,id)
        res.json(productoModificado2)
    } catch (error) {
        res.status(400).json({"error":" no se pudo modificar el producto"})
    }
})

app.delete('/api/products/:id', async (req, res) =>{
    try {
        const {id}=req.params
        const productoEliminar=await productManager.deleteProduct(id)
        res.json(productoEliminar)
    } catch (error) {
        res.status(400).json({"error":" no se pudo eliminar el producto"})
    }
})

app.post("/api/carts/", async (req,res)=>{
    try {
        const carritoCreado=await cartManager.createCart()
        res.json(carritoCreado)
    } catch (error) {
        res.status(400).json({"error":" no se pudo crear el carrito"})
    }
})

app.get("/api/carts/:id", async (req,res)=>{
    try {
        const {id}=req.params
        const carritoPorId= await cartManager.getCartbyId(id)
        res.json(carritoPorId)
    } catch (error) {
        res.status(400).json({"error":" no se encontro el carrito"})
    }
})

app.post("/api/carts/:cid/product/:pid", async (req,res)=>{
    try {
        const {cid}=req.params
        const {pid}=req.params
        const addProductsToCart= await cartManager.addProductsToCarts(cid,pid)
        res.json(addProductsToCart)
    } catch (error) {
        res.status(400).json({"error":" no se pudo agregar el producto al carrito"})
    }
})

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`)
})


