package tech.jarno.pingot.fabric;

import net.fabricmc.fabric.api.itemgroup.v1.ItemGroupEvents;
import net.minecraft.world.item.CreativeModeTabs;
import net.minecraft.world.item.Item;

final class FabricCreativeTab {

    private FabricCreativeTab() {
    }

    static void addToFoodAndDrinks(Item item) {
        ItemGroupEvents.modifyEntriesEvent(CreativeModeTabs.FOOD_AND_DRINKS).register(entries -> entries.accept(item));
    }
}
